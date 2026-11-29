package discounts

import (
	"context"
	"errors"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgtype"

	"vayro/backend/internal/dbgen"
)

type Repository interface {
	List(ctx context.Context) ([]Discount, error)
	GetByCode(ctx context.Context, code string) (Discount, error)
	Create(ctx context.Context, input CreateDiscountInput) (Discount, error)
	UpdateStatus(ctx context.Context, id, status string) (Discount, error)
}

type PostgresRepository struct {
	queries *dbgen.Queries
}

func NewRepository(queries *dbgen.Queries) Repository {
	return &PostgresRepository{queries: queries}
}

func (r *PostgresRepository) List(ctx context.Context) ([]Discount, error) {
	rows, err := r.queries.ListDiscounts(ctx)
	if err != nil {
		return nil, err
	}
	out := make([]Discount, 0, len(rows))
	for _, row := range rows {
		out = append(out, MapDiscount(row))
	}
	return out, nil
}

func (r *PostgresRepository) GetByCode(ctx context.Context, code string) (Discount, error) {
	row, err := r.queries.GetDiscountByCode(ctx, code)
	if errors.Is(err, pgx.ErrNoRows) {
		return Discount{}, ErrDiscountNotFound
	}
	if err != nil {
		return Discount{}, err
	}
	return MapDiscount(row), nil
}

func (r *PostgresRepository) Create(ctx context.Context, input CreateDiscountInput) (Discount, error) {
	var maxUses pgtype.Int4
	if input.MaxUses != nil {
		maxUses = pgtype.Int4{Int32: *input.MaxUses, Valid: true}
	}

	row, err := r.queries.CreateDiscount(ctx, dbgen.CreateDiscountParams{
		Code:          input.Code,
		DiscountType:  input.DiscountType,
		Value:         input.Value,
		MinOrderMinor: input.MinOrderMinor,
		MaxUses:       maxUses,
		Status:        input.Status,
	})
	if err != nil {
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.Code == "23505" {
			return Discount{}, ErrDiscountDuplicate
		}
		return Discount{}, err
	}
	return MapDiscount(row), nil
}

func (r *PostgresRepository) UpdateStatus(ctx context.Context, id, status string) (Discount, error) {
	var did pgtype.UUID
	if err := did.Scan(id); err != nil {
		return Discount{}, ErrDiscountNotFound
	}
	row, err := r.queries.UpdateDiscountStatus(ctx, dbgen.UpdateDiscountStatusParams{
		ID:     did,
		Status: status,
	})
	if errors.Is(err, pgx.ErrNoRows) {
		return Discount{}, ErrDiscountNotFound
	}
	if err != nil {
		return Discount{}, err
	}
	return MapDiscount(row), nil
}

func MapDiscount(row dbgen.Discount) Discount {
	var maxUses *int32
	if row.MaxUses.Valid {
		v := row.MaxUses.Int32
		maxUses = &v
	}
	return Discount{
		ID:            row.ID.String(),
		Code:          row.Code,
		DiscountType:  row.DiscountType,
		Value:         row.Value,
		MinOrderMinor: row.MinOrderMinor,
		MaxUses:       maxUses,
		UsedCount:     row.UsedCount,
		Status:        row.Status,
		Label:         FormatLabel(row.DiscountType, row.Value),
		CreatedAt:     row.CreatedAt.Time,
		UpdatedAt:     row.UpdatedAt.Time,
	}
}
