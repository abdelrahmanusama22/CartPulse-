package cart

import (
	"context"
	"crypto/rand"
	"encoding/base64"
	"errors"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5/pgxpool"

	"vayro/backend/internal/dbgen"
	"vayro/backend/internal/platform/database"
)

type Repository interface {
	GetCart(ctx context.Context, owner Owner) (CartResult, error)
	AddItem(ctx context.Context, owner Owner, variantID string, quantity int32) (CartResult, error)
	UpdateItem(ctx context.Context, owner Owner, itemID string, quantity int32) (CartResult, error)
	RemoveItem(ctx context.Context, owner Owner, itemID string) (CartResult, error)
	MergeGuestCartToUser(ctx context.Context, guestToken, userID string) error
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

func (r *PostgresRepository) GetCart(ctx context.Context, owner Owner) (CartResult, error) {
	var result CartResult
	err := database.WithTx(ctx, r.pool, func(tx pgx.Tx) error {
		q := r.queries.WithTx(tx)
		cartRow, clearGuest, err := r.resolveExistingCartTx(ctx, q, owner)
		if err != nil {
			return err
		}
		result.ClearGuestCookie = clearGuest
		if !cartRow.ID.Valid {
			stdShip, freeThresh := loadShippingConfigTx(ctx, q)
			result.Cart = emptyCart(stdShip, freeThresh)
			return nil
		}
		cart, err := r.buildCartTx(ctx, q, cartRow.ID)
		if err != nil {
			return err
		}
		result.Cart = cart
		return nil
	})
	return result, err
}

func (r *PostgresRepository) AddItem(ctx context.Context, owner Owner, variantID string, quantity int32) (CartResult, error) {
	var vid pgtype.UUID
	if err := vid.Scan(variantID); err != nil {
		return CartResult{}, ErrVariantNotFound
	}

	var result CartResult
	err := database.WithTx(ctx, r.pool, func(tx pgx.Tx) error {
		q := r.queries.WithTx(tx)

		info, err := q.GetVariantPurchasableInfo(ctx, vid)
		if errors.Is(err, pgx.ErrNoRows) || !info.VariantActive || info.ProductStatus != "active" {
			return ErrVariantNotFound
		}
		if err != nil {
			return err
		}

		cartRow, newToken, clearGuest, err := r.resolveOrCreateCartTx(ctx, q, owner)
		if err != nil {
			return err
		}
		result.NewGuestToken = newToken
		result.ClearGuestCookie = clearGuest

		existingQty := int32(0)
		if existing, err := q.GetCartItemByVariant(ctx, dbgen.GetCartItemByVariantParams{
			CartID:    cartRow.ID,
			VariantID: vid,
		}); err == nil {
			existingQty = existing.Quantity
		} else if !errors.Is(err, pgx.ErrNoRows) {
			return err
		}

		if existingQty+quantity > info.AvailableStock {
			return ErrInsufficientStock
		}

		if _, err := q.UpsertCartItem(ctx, dbgen.UpsertCartItemParams{
			CartID:    cartRow.ID,
			VariantID: vid,
			Quantity:  quantity,
		}); err != nil {
			return err
		}

		cart, err := r.buildCartTx(ctx, q, cartRow.ID)
		if err != nil {
			return err
		}
		result.Cart = cart
		return nil
	})
	return result, err
}

func (r *PostgresRepository) UpdateItem(ctx context.Context, owner Owner, itemID string, quantity int32) (CartResult, error) {
	var iid pgtype.UUID
	if err := iid.Scan(itemID); err != nil {
		return CartResult{}, ErrItemNotFound
	}

	var result CartResult
	err := database.WithTx(ctx, r.pool, func(tx pgx.Tx) error {
		q := r.queries.WithTx(tx)
		cartRow, clearGuest, err := r.resolveExistingCartTx(ctx, q, owner)
		if err != nil {
			return err
		}
		result.ClearGuestCookie = clearGuest
		if !cartRow.ID.Valid {
			return ErrItemNotFound
		}

		itemRow, err := q.GetCartItemByID(ctx, dbgen.GetCartItemByIDParams{
			ID:     iid,
			CartID: cartRow.ID,
		})
		if errors.Is(err, pgx.ErrNoRows) {
			return ErrItemNotFound
		}
		if err != nil {
			return err
		}

		if quantity <= 0 {
			if err := q.DeleteCartItem(ctx, dbgen.DeleteCartItemParams{
				ID:     iid,
				CartID: cartRow.ID,
			}); err != nil {
				return err
			}
		} else {
			info, err := q.GetVariantPurchasableInfo(ctx, itemRow.VariantID)
			if errors.Is(err, pgx.ErrNoRows) {
				return ErrVariantNotFound
			}
			if err != nil {
				return err
			}
			if quantity > info.AvailableStock {
				return ErrInsufficientStock
			}
			if _, err := q.UpdateCartItemQuantity(ctx, dbgen.UpdateCartItemQuantityParams{
				ID:       iid,
				CartID:   cartRow.ID,
				Quantity: quantity,
			}); err != nil {
				return err
			}
		}

		cart, err := r.buildCartTx(ctx, q, cartRow.ID)
		if err != nil {
			return err
		}
		result.Cart = cart
		return nil
	})
	return result, err
}

func (r *PostgresRepository) RemoveItem(ctx context.Context, owner Owner, itemID string) (CartResult, error) {
	return r.UpdateItem(ctx, owner, itemID, 0)
}

func (r *PostgresRepository) MergeGuestCartToUser(ctx context.Context, guestToken, userID string) error {
	if guestToken == "" || userID == "" {
		return nil
	}
	var uid pgtype.UUID
	if err := uid.Scan(userID); err != nil {
		return err
	}

	return database.WithTx(ctx, r.pool, func(tx pgx.Tx) error {
		q := r.queries.WithTx(tx)

		guestCart, err := q.GetActiveCartByGuestToken(ctx, pgtype.Text{String: guestToken, Valid: true})
		if errors.Is(err, pgx.ErrNoRows) {
			return nil
		}
		if err != nil {
			return err
		}

		userCart, err := q.GetActiveCartByUserID(ctx, uid)
		if errors.Is(err, pgx.ErrNoRows) {
			userCart, err = q.CreateCart(ctx, dbgen.CreateCartParams{UserID: uid})
			if err != nil {
				return err
			}
		} else if err != nil {
			return err
		}

		if guestCart.ID == userCart.ID {
			return nil
		}

		return mergeGuestItemsTx(ctx, q, guestCart.ID, userCart.ID)
	})
}

func (r *PostgresRepository) resolveExistingCartTx(ctx context.Context, q *dbgen.Queries, owner Owner) (dbgen.Cart, bool, error) {
	if owner.UserID != "" {
		var uid pgtype.UUID
		if err := uid.Scan(owner.UserID); err != nil {
			return dbgen.Cart{}, false, err
		}
		userCart, err := q.GetActiveCartByUserID(ctx, uid)
		hasUserCart := err == nil
		if err != nil && !errors.Is(err, pgx.ErrNoRows) {
			return dbgen.Cart{}, false, err
		}

		clearGuest := false
		if owner.GuestToken != "" {
			// Always clear any guest cookie once a customer is authenticated so stale tokens never linger.
			clearGuest = true
			guestCart, gErr := q.GetActiveCartByGuestToken(ctx, pgtype.Text{String: owner.GuestToken, Valid: true})
			if gErr == nil {
				if !hasUserCart {
					userCart, err = q.CreateCart(ctx, dbgen.CreateCartParams{UserID: uid})
					if err != nil {
						return dbgen.Cart{}, false, err
					}
					hasUserCart = true
				}
				if err := mergeGuestItemsTx(ctx, q, guestCart.ID, userCart.ID); err != nil {
					return dbgen.Cart{}, false, err
				}
				return userCart, true, nil
			} else if !errors.Is(gErr, pgx.ErrNoRows) {
				return dbgen.Cart{}, false, gErr
			}
		}

		if hasUserCart {
			return userCart, clearGuest, nil
		}
		return dbgen.Cart{}, clearGuest, nil
	}

	if owner.GuestToken != "" {
		guestCart, err := q.GetActiveCartByGuestToken(ctx, pgtype.Text{String: owner.GuestToken, Valid: true})
		if errors.Is(err, pgx.ErrNoRows) {
			return dbgen.Cart{}, true, nil
		}
		return guestCart, false, err
	}

	return dbgen.Cart{}, false, nil
}

func (r *PostgresRepository) resolveOrCreateCartTx(ctx context.Context, q *dbgen.Queries, owner Owner) (dbgen.Cart, string, bool, error) {
	existing, clearGuest, err := r.resolveExistingCartTx(ctx, q, owner)
	if err != nil {
		return dbgen.Cart{}, "", false, err
	}
	if existing.ID.Valid {
		return existing, "", clearGuest, nil
	}

	if owner.UserID != "" {
		var uid pgtype.UUID
		if err := uid.Scan(owner.UserID); err != nil {
			return dbgen.Cart{}, "", false, err
		}
		created, err := q.CreateCart(ctx, dbgen.CreateCartParams{UserID: uid})
		return created, "", clearGuest, err
	}

	// Always mint a fresh cryptographic guest token whenever no active guest cart exists
	// so previously converted/merged guest cookies never collide with historical rows.
	buf := make([]byte, 24)
	if _, err := rand.Read(buf); err != nil {
		return dbgen.Cart{}, "", false, err
	}
	newToken := base64.RawURLEncoding.EncodeToString(buf)
	created, err := q.CreateCart(ctx, dbgen.CreateCartParams{
		GuestToken: pgtype.Text{String: newToken, Valid: true},
	})
	return created, newToken, false, err
}

func mergeGuestItemsTx(ctx context.Context, q *dbgen.Queries, guestCartID, userCartID pgtype.UUID) error {
	guestItems, err := q.ListCartItemsDetailed(ctx, guestCartID)
	if err != nil {
		return err
	}
	for _, gi := range guestItems {
		if gi.AvailableStock <= 0 || gi.ProductStatus != "active" || !gi.VariantActive {
			continue
		}
		existingQty := int32(0)
		if existing, err := q.GetCartItemByVariant(ctx, dbgen.GetCartItemByVariantParams{
			CartID:    userCartID,
			VariantID: gi.VariantID,
		}); err == nil {
			existingQty = existing.Quantity
		}
		addQty := gi.Quantity
		if existingQty+addQty > gi.AvailableStock {
			addQty = gi.AvailableStock - existingQty
		}
		if addQty > 0 {
			if _, err := q.UpsertCartItem(ctx, dbgen.UpsertCartItemParams{
				CartID:    userCartID,
				VariantID: gi.VariantID,
				Quantity:  addQty,
			}); err != nil {
				return err
			}
		}
	}
	if err := q.ClearCartItems(ctx, guestCartID); err != nil {
		return err
	}
	return q.MarkCartMerged(ctx, guestCartID)
}

func (r *PostgresRepository) buildCartTx(ctx context.Context, q *dbgen.Queries, cartID pgtype.UUID) (Cart, error) {
	rows, err := q.ListCartItemsDetailed(ctx, cartID)
	if err != nil {
		return Cart{}, err
	}
	items := make([]Item, 0, len(rows))
	for _, row := range rows {
		items = append(items, Item{
			ID:              row.ID.String(),
			VariantID:       row.VariantID.String(),
			ProductID:       row.ProductID.String(),
			ProductName:     row.ProductName,
			ProductSlug:     row.ProductSlug,
			SKU:             row.Sku,
			Color:           row.Color,
			Size:            row.Size,
			PriceMinor:      row.PriceMinor,
			Quantity:        row.Quantity,
			LineTotalMinor:  row.PriceMinor * int64(row.Quantity),
			AvailableStock:  row.AvailableStock,
			PrimaryImageURL: row.PrimaryImageUrl,
		})
	}

	stdShip, freeThresh := loadShippingConfigTx(ctx, q)
	itemCount, subtotal, shipping, total := CalculateTotalsWithShipping(items, stdShip, freeThresh)
	return Cart{
		ID:                         cartID.String(),
		Items:                      items,
		ItemCount:                  itemCount,
		SubtotalMinor:              subtotal,
		ShippingMinor:              shipping,
		StandardShippingMinor:      stdShip,
		FreeShippingThresholdMinor: freeThresh,
		TotalMinor:                 total,
	}, nil
}

func loadShippingConfigTx(ctx context.Context, q *dbgen.Queries) (int64, int64) {
	if s, err := q.GetStoreSettings(ctx); err == nil {
		return s.StandardShippingMinor, s.FreeShippingThresholdMinor
	}
	return StandardShippingMinor, FreeShippingThresholdMinor
}

func emptyCart(standardShipping, freeThreshold int64) Cart {
	return Cart{
		Items:                      []Item{},
		ItemCount:                  0,
		SubtotalMinor:              0,
		ShippingMinor:              0,
		StandardShippingMinor:      standardShipping,
		FreeShippingThresholdMinor: freeThreshold,
		TotalMinor:                 0,
	}
}
