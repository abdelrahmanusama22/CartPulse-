package customers

import (
	"context"
	"strings"

	"vayro/backend/internal/dbgen"
)

type Repository interface {
	ListAdminCustomers(ctx context.Context, search string) ([]AdminCustomer, error)
}

type PostgresRepository struct {
	queries *dbgen.Queries
}

func NewRepository(queries *dbgen.Queries) Repository {
	return &PostgresRepository{queries: queries}
}

func (r *PostgresRepository) ListAdminCustomers(ctx context.Context, search string) ([]AdminCustomer, error) {
	rows, err := r.queries.ListAdminCustomers(ctx, strings.TrimSpace(search))
	if err != nil {
		return nil, err
	}
	items := make([]AdminCustomer, 0, len(rows))
	for _, row := range rows {
		items = append(items, AdminCustomer{
			ID:              row.ID,
			FullName:        row.FullName,
			Email:           row.Email,
			City:            row.City,
			Country:         row.Country,
			OrdersCount:     row.OrdersCount,
			TotalSpentMinor: row.TotalSpentMinor,
			CreatedAt:       row.CreatedAt.Time,
		})
	}
	return items, nil
}
