package inventory

import (
	"context"
	"errors"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5/pgxpool"

	"vayro/backend/internal/dbgen"
	"vayro/backend/internal/platform/database"
)

type Repository interface {
	ListAdminInventory(ctx context.Context) ([]AdminInventoryItem, error)
	AdjustVariantStock(ctx context.Context, input AdjustInput) (Level, error)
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

func (r *PostgresRepository) ListAdminInventory(ctx context.Context) ([]AdminInventoryItem, error) {
	rows, err := r.queries.ListAdminInventory(ctx)
	if err != nil {
		return nil, err
	}
	items := make([]AdminInventoryItem, 0, len(rows))
	for _, row := range rows {
		items = append(items, AdminInventoryItem{
			VariantID:         row.VariantID.String(),
			ProductID:         row.ProductID.String(),
			ProductName:       row.ProductName,
			ProductSlug:       row.ProductSlug,
			SKU:               row.Sku,
			Color:             row.Color,
			Size:              row.Size,
			IsActive:          row.IsActive,
			OnHand:            row.OnHand,
			Reserved:          row.Reserved,
			AvailableStock:    row.AvailableStock,
			LowStockThreshold: row.LowStockThreshold,
			UpdatedAt:         row.UpdatedAt.Time,
		})
	}
	return items, nil
}

func (r *PostgresRepository) AdjustVariantStock(ctx context.Context, input AdjustInput) (Level, error) {
	var variantID pgtype.UUID
	if err := variantID.Scan(input.VariantID); err != nil {
		return Level{}, ErrVariantNotFound
	}

	var updated dbgen.InventoryLevel
	err := database.WithTx(ctx, r.pool, func(tx pgx.Tx) error {
		q := r.queries.WithTx(tx)

		level, err := q.GetInventoryLevelForUpdate(ctx, variantID)
		if errors.Is(err, pgx.ErrNoRows) {
			level, err = q.UpsertInventoryLevel(ctx, dbgen.UpsertInventoryLevelParams{
				VariantID:         variantID,
				OnHand:            0,
				LowStockThreshold: 10,
			})
			if err != nil {
				var pgErr *pgconn.PgError
				if errors.As(err, &pgErr) && pgErr.Code == "23503" {
					return ErrVariantNotFound
				}
				return err
			}
		} else if err != nil {
			return err
		}

		newOnHand, delta, err := computeStockTransition(level.OnHand, level.Reserved, input.Delta, input.SetOnHand)
		if err != nil {
			return err
		}

		updated, err = q.UpdateInventoryOnHand(ctx, dbgen.UpdateInventoryOnHandParams{
			VariantID: variantID,
			OnHand:    newOnHand,
		})
		if err != nil {
			return err
		}

		if delta != 0 {
			movementType := input.MovementType
			if movementType == "" {
				if delta > 0 {
					movementType = "restock"
				} else {
					movementType = "adjustment"
				}
			}
			var reason pgtype.Text
			if input.Reason != "" {
				reason = pgtype.Text{String: input.Reason, Valid: true}
			}
			if _, err := q.CreateInventoryMovement(ctx, dbgen.CreateInventoryMovementParams{
				VariantID:    variantID,
				MovementType: movementType,
				Quantity:     delta,
				Reason:       reason,
			}); err != nil {
				return err
			}
		}
		return nil
	})
	if err != nil {
		return Level{}, err
	}

	avail := updated.OnHand - updated.Reserved
	if avail < 0 {
		avail = 0
	}
	return Level{
		ID:                updated.ID.String(),
		VariantID:         updated.VariantID.String(),
		OnHand:            updated.OnHand,
		Reserved:          updated.Reserved,
		AvailableStock:    avail,
		LowStockThreshold: updated.LowStockThreshold,
		UpdatedAt:         updated.UpdatedAt.Time,
	}, nil
}

func computeStockTransition(currentOnHand, reserved int32, delta, setOnHand *int32) (int32, int32, error) {
	var target int32
	switch {
	case setOnHand != nil:
		target = *setOnHand
	case delta != nil:
		if *delta == 0 {
			return 0, 0, ErrZeroAdjustment
		}
		target = currentOnHand + *delta
	default:
		return 0, 0, ErrZeroAdjustment
	}

	if target < 0 || target < reserved {
		return 0, 0, ErrInsufficientStock
	}
	return target, target - currentOnHand, nil
}
