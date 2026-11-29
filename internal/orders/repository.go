package orders

import (
	"context"
	"errors"
	"fmt"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5/pgxpool"

	"vayro/backend/internal/dbgen"
	"vayro/backend/internal/platform/database"
)

type Repository interface {
	GetByNumber(ctx context.Context, orderNumber string) (OrderDetail, error)
	GetByID(ctx context.Context, id string) (OrderDetail, error)
	ListByUserID(ctx context.Context, userID string) ([]OrderDetail, error)
	ListAdminOrders(ctx context.Context, filter AdminOrderFilter) (AdminOrderListResult, error)
	UpdateOrderStatus(ctx context.Context, input UpdateOrderStatusInput) (OrderDetail, error)
}

type PostgresRepository struct {
	pool    *pgxpool.Pool
	queries *dbgen.Queries
}

func NewRepository(pool *pgxpool.Pool, queries *dbgen.Queries) Repository {
	return &PostgresRepository{
		pool:    pool,
		queries: queries,
	}
}

func (r *PostgresRepository) GetByNumber(ctx context.Context, orderNumber string) (OrderDetail, error) {
	row, err := r.queries.GetOrderByNumber(ctx, orderNumber)
	if errors.Is(err, pgx.ErrNoRows) {
		return OrderDetail{}, ErrOrderNotFound
	}
	if err != nil {
		return OrderDetail{}, err
	}
	return HydrateOrderDetail(ctx, r.queries, row)
}

func (r *PostgresRepository) GetByID(ctx context.Context, id string) (OrderDetail, error) {
	var oid pgtype.UUID
	if err := oid.Scan(id); err != nil {
		return OrderDetail{}, ErrOrderNotFound
	}
	row, err := r.queries.GetOrderByID(ctx, oid)
	if errors.Is(err, pgx.ErrNoRows) {
		return OrderDetail{}, ErrOrderNotFound
	}
	if err != nil {
		return OrderDetail{}, err
	}
	return HydrateOrderDetail(ctx, r.queries, row)
}

func (r *PostgresRepository) ListByUserID(ctx context.Context, userID string) ([]OrderDetail, error) {
	var uid pgtype.UUID
	if err := uid.Scan(userID); err != nil {
		return []OrderDetail{}, nil
	}
	rows, err := r.queries.ListOrdersByUserID(ctx, uid)
	if err != nil {
		return nil, err
	}
	out := make([]OrderDetail, 0, len(rows))
	for _, row := range rows {
		detail, err := HydrateOrderDetail(ctx, r.queries, row)
		if err != nil {
			return nil, err
		}
		out = append(out, detail)
	}
	return out, nil
}

func (r *PostgresRepository) ListAdminOrders(ctx context.Context, filter AdminOrderFilter) (AdminOrderListResult, error) {
	offset := (filter.Page - 1) * filter.Limit

	countsRow, err := r.queries.GetAdminOrderCounts(ctx)
	if err != nil {
		return AdminOrderListResult{}, err
	}

	filteredTotal, err := r.queries.CountAdminOrdersFiltered(ctx, dbgen.CountAdminOrdersFilteredParams{
		Status: filter.Status,
		Search: filter.Search,
	})
	if err != nil {
		return AdminOrderListResult{}, err
	}

	rows, err := r.queries.ListAdminOrders(ctx, dbgen.ListAdminOrdersParams{
		Status: filter.Status,
		Search: filter.Search,
		Limit:  filter.Limit,
		Offset: offset,
	})
	if err != nil {
		return AdminOrderListResult{}, err
	}

	items := make([]OrderSummary, 0, len(rows))
	for _, row := range rows {
		items = append(items, MapOrderSummary(row))
	}

	totalPages := int32(1)
	if filteredTotal > 0 {
		totalPages = (filteredTotal + filter.Limit - 1) / filter.Limit
	}

	return AdminOrderListResult{
		Data: items,
		Counts: AdminOrderCounts{
			Total:      countsRow.Total,
			ToFulfill:  countsRow.ToFulfill,
			Processing: countsRow.Processing,
			OnTheWay:   countsRow.OnTheWay,
			Delivered:  countsRow.Delivered,
			Cancelled:  countsRow.Cancelled,
		},
		Pagination: AdminOrderPagination{
			Page:       filter.Page,
			Limit:      filter.Limit,
			Total:      filteredTotal,
			TotalPages: totalPages,
			HasMore:    filter.Page < totalPages,
		},
	}, nil
}

func (r *PostgresRepository) UpdateOrderStatus(ctx context.Context, input UpdateOrderStatusInput) (OrderDetail, error) {
	var oid pgtype.UUID
	if err := oid.Scan(input.OrderID); err != nil {
		return OrderDetail{}, ErrOrderNotFound
	}
	var actorID pgtype.UUID
	if input.ActorUserID != "" {
		_ = actorID.Scan(input.ActorUserID)
	}

	var detail OrderDetail
	err := database.WithTx(ctx, r.pool, func(tx pgx.Tx) error {
		q := r.queries.WithTx(tx)

		existing, err := q.GetOrderByIDForUpdate(ctx, oid)
		if errors.Is(err, pgx.ErrNoRows) {
			return ErrOrderNotFound
		}
		if err != nil {
			return err
		}

		nextFulfillment := existing.FulfillmentStatus
		if input.FulfillmentStatus != "" {
			nextFulfillment = input.FulfillmentStatus
		}
		nextPayment := existing.PaymentStatus
		if input.PaymentStatus != "" {
			nextPayment = input.PaymentStatus
		}

		updated, err := q.UpdateOrderStatus(ctx, dbgen.UpdateOrderStatusParams{
			ID:                oid,
			FulfillmentStatus: nextFulfillment,
			PaymentStatus:     nextPayment,
		})
		if err != nil {
			return err
		}

		// Atomically restore inventory exactly once when transitioning into cancelled.
		if existing.FulfillmentStatus != "cancelled" && nextFulfillment == "cancelled" {
			items, err := q.ListOrderItems(ctx, oid)
			if err != nil {
				return err
			}
			for _, it := range items {
				if _, err := q.RestoreInventoryOnHand(ctx, dbgen.RestoreInventoryOnHandParams{
					VariantID: it.VariantID,
					Quantity:  it.Quantity,
				}); err != nil && !errors.Is(err, pgx.ErrNoRows) {
					return err
				}
				if _, err := q.CreateInventoryMovement(ctx, dbgen.CreateInventoryMovementParams{
					VariantID:    it.VariantID,
					MovementType: "release",
					Quantity:     it.Quantity,
					Reason:       pgtype.Text{String: fmt.Sprintf("order_cancelled:%s", existing.OrderNumber), Valid: true},
				}); err != nil {
					return err
				}
			}
		}

		eventNote := input.Note
		if eventNote == "" {
			eventNote = fmt.Sprintf("Status updated to fulfillment=%s, payment=%s", nextFulfillment, nextPayment)
		}
		eventType := "status_updated"
		if nextFulfillment == "cancelled" && existing.FulfillmentStatus != "cancelled" {
			eventType = "order_cancelled"
		}
		if _, err := q.CreateOrderEvent(ctx, dbgen.CreateOrderEventParams{
			OrderID:     oid,
			EventType:   eventType,
			Note:        pgtype.Text{String: eventNote, Valid: true},
			ActorUserID: actorID,
		}); err != nil {
			return err
		}

		detail, err = HydrateOrderDetail(ctx, q, updated)
		return err
	})
	if err != nil {
		return OrderDetail{}, err
	}
	return detail, nil
}

func HydrateOrderDetail(ctx context.Context, q *dbgen.Queries, row dbgen.Order) (OrderDetail, error) {
	itemsRows, err := q.ListOrderItems(ctx, row.ID)
	if err != nil {
		return OrderDetail{}, err
	}
	items := make([]OrderItem, 0, len(itemsRows))
	for _, it := range itemsRows {
		items = append(items, OrderItem{
			ID:             it.ID.String(),
			OrderID:        it.OrderID.String(),
			ProductID:      it.ProductID.String(),
			VariantID:      it.VariantID.String(),
			ProductName:    it.ProductName,
			SKU:            it.Sku,
			Size:           textPtr(it.Size),
			Color:          textPtr(it.Color),
			UnitPriceMinor: it.UnitPriceMinor,
			Quantity:       it.Quantity,
			LineTotalMinor: it.LineTotalMinor,
		})
	}

	var addrPtr *OrderAddress
	if addr, err := q.GetOrderAddress(ctx, row.ID); err == nil {
		addrPtr = &OrderAddress{
			FirstName:    addr.FirstName,
			LastName:     addr.LastName,
			AddressLine1: addr.AddressLine1,
			AddressLine2: textPtr(addr.AddressLine2),
			City:         addr.City,
			PostalCode:   textPtr(addr.PostalCode),
			Country:      addr.Country,
			Phone:        addr.Phone,
		}
	} else if !errors.Is(err, pgx.ErrNoRows) {
		return OrderDetail{}, err
	}

	eventRows, err := q.ListOrderEvents(ctx, row.ID)
	if err != nil {
		return OrderDetail{}, err
	}
	events := make([]OrderEvent, 0, len(eventRows))
	for _, ev := range eventRows {
		var actor *string
		if ev.ActorUserID.Valid {
			v := ev.ActorUserID.String()
			actor = &v
		}
		events = append(events, OrderEvent{
			ID:          ev.ID.String(),
			EventType:   ev.EventType,
			Note:        textPtr(ev.Note),
			ActorUserID: actor,
			CreatedAt:   ev.CreatedAt.Time,
		})
	}

	return OrderDetail{
		OrderSummary: MapOrderSummary(row),
		Items:        items,
		Address:      addrPtr,
		Events:       events,
	}, nil
}

func MapOrderSummary(row dbgen.Order) OrderSummary {
	var uid *string
	if row.UserID.Valid {
		v := row.UserID.String()
		uid = &v
	}
	return OrderSummary{
		ID:                row.ID.String(),
		OrderNumber:       row.OrderNumber,
		UserID:            uid,
		CustomerEmail:     row.CustomerEmail,
		CustomerName:      row.CustomerName,
		CustomerPhone:     row.CustomerPhone,
		PaymentMethod:     row.PaymentMethod,
		PaymentStatus:     row.PaymentStatus,
		FulfillmentStatus: row.FulfillmentStatus,
		SubtotalMinor:     row.SubtotalMinor,
		ShippingMinor:     row.ShippingMinor,
		DiscountMinor:     row.DiscountMinor,
		TotalMinor:        row.TotalMinor,
		DiscountCode:      textPtr(row.DiscountCode),
		CreatedAt:         row.CreatedAt.Time,
		UpdatedAt:         row.UpdatedAt.Time,
	}
}

func textPtr(t pgtype.Text) *string {
	if !t.Valid {
		return nil
	}
	v := t.String
	return &v
}
