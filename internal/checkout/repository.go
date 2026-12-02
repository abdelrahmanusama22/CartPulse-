package checkout

import (
	"context"
	"errors"
	"fmt"
	"sort"
	"strings"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5/pgxpool"

	"vayro/backend/internal/cart"
	"vayro/backend/internal/dbgen"
	"vayro/backend/internal/discounts"
	"vayro/backend/internal/ledger"
	"vayro/backend/internal/orders"
	"vayro/backend/internal/platform/database"
)

type Repository interface {
	PlaceOrder(ctx context.Context, input PlaceOrderInput) (orders.OrderDetail, bool, error)
}

type LedgerRecorder interface {
	AppendOrderBlockTx(ctx context.Context, tx pgx.Tx, snapshot ledger.OrderSnapshot) (ledger.Block, error)
}

type PostgresRepository struct {
	pool    *pgxpool.Pool
	queries *dbgen.Queries
	ledger  LedgerRecorder
}

func NewRepository(pool *pgxpool.Pool, queries *dbgen.Queries, ledgerRecorder LedgerRecorder) Repository {
	return &PostgresRepository{
		pool:    pool,
		queries: queries,
		ledger:  ledgerRecorder,
	}
}

// PlaceOrder atomically validates stock, deducts inventory, creates order snapshots,
// and converts the cart inside a single PostgreSQL transaction.
// Returns (orderDetail, wasIdempotentReplay, err).
func (r *PostgresRepository) PlaceOrder(ctx context.Context, input PlaceOrderInput) (orders.OrderDetail, bool, error) {
	var detail orders.OrderDetail
	var replayed bool

	err := database.WithTx(ctx, r.pool, func(tx pgx.Tx) error {
		q := r.queries.WithTx(tx)

		// 1. Idempotency check: return existing order without touching stock or cart.
		if input.IdempotencyKey != "" {
			existing, err := q.GetOrderByIdempotencyKey(ctx, pgtype.Text{String: input.IdempotencyKey, Valid: true})
			if err == nil {
				detail, err = orders.HydrateOrderDetail(ctx, q, existing)
				replayed = true
				return err
			}
			if !errors.Is(err, pgx.ErrNoRows) {
				return err
			}
		}

		// 2. Resolve caller's active cart (merging guest cart if logged in).
		cartRow, err := r.resolveCheckoutCartTx(ctx, q, input)
		if err != nil {
			return err
		}
		if !cartRow.ID.Valid {
			return ErrEmptyCart
		}

		cartItems, err := q.ListCartItemsDetailed(ctx, cartRow.ID)
		if err != nil {
			return err
		}
		if len(cartItems) == 0 {
			return ErrEmptyCart
		}

		// Deterministic lock ordering by variant_id prevents deadlocks under concurrency.
		sort.Slice(cartItems, func(i, j int) bool {
			return cartItems[i].VariantID.String() < cartItems[j].VariantID.String()
		})

		// 3. Re-validate live product status, lock inventory rows FOR UPDATE, and compute authoritative subtotal.
		var subtotalMinor int64
		for _, item := range cartItems {
			if item.ProductStatus != "active" || !item.VariantActive {
				return ErrItemUnavailable
			}

			level, err := q.GetInventoryLevelForUpdate(ctx, item.VariantID)
			if errors.Is(err, pgx.ErrNoRows) {
				return &StockConflictError{
					ProductName: item.ProductName,
					SKU:         item.Sku,
					Available:   0,
					Requested:   item.Quantity,
				}
			}
			if err != nil {
				return err
			}

			avail := level.OnHand - level.Reserved
			if avail < item.Quantity {
				return &StockConflictError{
					ProductName: item.ProductName,
					SKU:         item.Sku,
					Available:   max(avail, 0),
					Requested:   item.Quantity,
				}
			}

			// Atomic conditional stock deduction.
			if _, err := q.DeductInventoryOnHandAtomic(ctx, dbgen.DeductInventoryOnHandAtomicParams{
				VariantID: item.VariantID,
				Quantity:  item.Quantity,
			}); errors.Is(err, pgx.ErrNoRows) {
				return &StockConflictError{
					ProductName: item.ProductName,
					SKU:         item.Sku,
					Available:   max(avail, 0),
					Requested:   item.Quantity,
				}
			} else if err != nil {
				return err
			}

			if _, err := q.CreateInventoryMovement(ctx, dbgen.CreateInventoryMovementParams{
				VariantID:    item.VariantID,
				MovementType: "commit",
				Quantity:     -item.Quantity,
				Reason:       pgtype.Text{String: "order_placed", Valid: true},
			}); err != nil {
				return err
			}

			subtotalMinor += item.PriceMinor * int64(item.Quantity)
		}

		// 4. Load live store settings and enforce payment/shipping rules.
		stdShipping := cart.StandardShippingMinor
		freeThreshold := cart.FreeShippingThresholdMinor
		codEnabled := true
		if s, err := q.GetStoreSettings(ctx); err == nil {
			stdShipping = s.StandardShippingMinor
			freeThreshold = s.FreeShippingThresholdMinor
			codEnabled = s.CodEnabled
		}
		if input.PaymentMethod == "cod" && !codEnabled {
			return ErrCODDisabled
		}

		// Evaluate DB-backed discount and atomically increment used_count inside this tx.
		discountMinor := int64(0)
		appliedCode := ""
		if code := strings.ToUpper(strings.TrimSpace(input.DiscountCode)); code != "" {
			discRow, err := q.GetDiscountByCode(ctx, code)
			if errors.Is(err, pgx.ErrNoRows) {
				return discounts.ErrDiscountNotFound
			}
			if err != nil {
				return err
			}
			disc := discounts.MapDiscount(discRow)
			amount, _, err := discounts.Evaluate(disc, subtotalMinor)
			if err != nil {
				return err
			}
			if _, err := q.IncrementDiscountUsageAtomic(ctx, discRow.ID); errors.Is(err, pgx.ErrNoRows) {
				return discounts.ErrDiscountExhausted
			} else if err != nil {
				return err
			}
			discountMinor = amount
			appliedCode = disc.Code
		}

		pricing := FinalizePricingWithShipping(subtotalMinor, discountMinor, appliedCode, stdShipping, freeThreshold)

		// 5. Generate sequential human-friendly order number (VY-1001, VY-1002, ...).
		seq, err := q.NextOrderNumberSeq(ctx)
		if err != nil {
			return err
		}
		orderNumber := fmt.Sprintf("VY-%d", seq)

		paymentStatus := "pending"
		if input.PaymentMethod == "card" {
			paymentStatus = "paid"
		}

		var userID pgtype.UUID
		if input.Owner.UserID != "" {
			_ = userID.Scan(input.Owner.UserID)
		}

		customerName := strings.TrimSpace(input.FirstName + " " + input.LastName)
		var discountCodeText pgtype.Text
		if pricing.DiscountCode != "" {
			discountCodeText = pgtype.Text{String: pricing.DiscountCode, Valid: true}
		}
		var idemKeyText pgtype.Text
		if input.IdempotencyKey != "" {
			idemKeyText = pgtype.Text{String: input.IdempotencyKey, Valid: true}
		}

		createdOrder, err := q.CreateOrder(ctx, dbgen.CreateOrderParams{
			OrderNumber:       orderNumber,
			UserID:            userID,
			CustomerEmail:     input.Email,
			CustomerName:      customerName,
			CustomerPhone:     input.Phone,
			PaymentMethod:     input.PaymentMethod,
			PaymentStatus:     paymentStatus,
			FulfillmentStatus: "unfulfilled",
			SubtotalMinor:     pricing.SubtotalMinor,
			ShippingMinor:     pricing.ShippingMinor,
			DiscountMinor:     pricing.DiscountMinor,
			TotalMinor:        pricing.TotalMinor,
			DiscountCode:      discountCodeText,
			IdempotencyKey:    idemKeyText,
		})
		if err != nil {
			return err
		}

		// 6. Snapshot order line items.
		snapshotItems := make([]ledger.OrderSnapshotItem, 0, len(cartItems))
		for _, item := range cartItems {
			lineTotal := item.PriceMinor * int64(item.Quantity)
			if _, err := q.CreateOrderItem(ctx, dbgen.CreateOrderItemParams{
				OrderID:        createdOrder.ID,
				ProductID:      item.ProductID,
				VariantID:      item.VariantID,
				ProductName:    item.ProductName,
				Sku:            item.Sku,
				Size:           pgtype.Text{String: item.Size, Valid: item.Size != ""},
				Color:          pgtype.Text{String: item.Color, Valid: item.Color != ""},
				UnitPriceMinor: item.PriceMinor,
				Quantity:       item.Quantity,
				LineTotalMinor: lineTotal,
			}); err != nil {
				return err
			}
			snapshotItems = append(snapshotItems, ledger.OrderSnapshotItem{
				VariantID:      item.VariantID.String(),
				SKU:            item.Sku,
				Quantity:       item.Quantity,
				UnitPriceMinor: item.PriceMinor,
				LineTotalMinor: lineTotal,
			})
		}

		// 7. Snapshot shipping address.
		if _, err := q.CreateOrderAddress(ctx, dbgen.CreateOrderAddressParams{
			OrderID:      createdOrder.ID,
			FirstName:    input.FirstName,
			LastName:     input.LastName,
			AddressLine1: input.AddressLine1,
			AddressLine2: optionalText(input.AddressLine2),
			City:         input.City,
			PostalCode:   optionalText(input.PostalCode),
			Country:      input.Country,
			Phone:        input.Phone,
		}); err != nil {
			return err
		}

		// 8. Record initial order lifecycle event.
		note := fmt.Sprintf("Order placed via %s (%s)", input.PaymentMethod, paymentStatus)
		if _, err := q.CreateOrderEvent(ctx, dbgen.CreateOrderEventParams{
			OrderID:     createdOrder.ID,
			EventType:   "order_placed",
			Note:        pgtype.Text{String: note, Valid: true},
			ActorUserID: userID,
		}); err != nil {
			return err
		}

		// 9. Mark cart converted.
		if err := q.MarkCartConverted(ctx, cartRow.ID); err != nil {
			return err
		}

		// 10. Atomically seal immutable order snapshot into the hash-chained ledger.
		if r.ledger != nil {
			if _, err := r.ledger.AppendOrderBlockTx(ctx, tx, ledger.OrderSnapshot{
				OrderID:       createdOrder.ID.String(),
				OrderNumber:   createdOrder.OrderNumber,
				Email:         createdOrder.CustomerEmail,
				Currency:      ledger.DefaultCurrency,
				SubtotalMinor: createdOrder.SubtotalMinor,
				DiscountMinor: createdOrder.DiscountMinor,
				ShippingMinor: createdOrder.ShippingMinor,
				TotalMinor:    createdOrder.TotalMinor,
				PaymentMethod: createdOrder.PaymentMethod,
				Items:         snapshotItems,
			}); err != nil {
				return err
			}
		}

		detail, err = orders.HydrateOrderDetail(ctx, q, createdOrder)
		return err
	})
	if err != nil {
		return orders.OrderDetail{}, false, err
	}
	return detail, replayed, nil
}

func (r *PostgresRepository) resolveCheckoutCartTx(ctx context.Context, q *dbgen.Queries, input PlaceOrderInput) (dbgen.Cart, error) {
	if input.Owner.UserID != "" {
		var uid pgtype.UUID
		if err := uid.Scan(input.Owner.UserID); err == nil {
			c, err := q.GetActiveCartByUserID(ctx, uid)
			if err == nil {
				return c, nil
			}
			if !errors.Is(err, pgx.ErrNoRows) {
				return dbgen.Cart{}, err
			}
		}
	}
	if input.Owner.GuestToken != "" {
		c, err := q.GetActiveCartByGuestToken(ctx, pgtype.Text{String: input.Owner.GuestToken, Valid: true})
		if err == nil {
			return c, nil
		}
		if !errors.Is(err, pgx.ErrNoRows) {
			return dbgen.Cart{}, err
		}
	}
	return dbgen.Cart{}, nil
}

func optionalText(s string) pgtype.Text {
	trimmed := strings.TrimSpace(s)
	if trimmed == "" {
		return pgtype.Text{Valid: false}
	}
	return pgtype.Text{String: trimmed, Valid: true}
}
