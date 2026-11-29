package store

import (
	"context"
	"errors"

	"github.com/jackc/pgx/v5"

	"vayro/backend/internal/dbgen"
)

type Repository interface {
	GetSettings(ctx context.Context) (Settings, error)
	UpdateSettings(ctx context.Context, input UpdateSettingsInput) (Settings, error)
}

type PostgresRepository struct {
	queries *dbgen.Queries
}

func NewRepository(queries *dbgen.Queries) Repository {
	return &PostgresRepository{queries: queries}
}

func (r *PostgresRepository) GetSettings(ctx context.Context) (Settings, error) {
	row, err := r.queries.GetStoreSettings(ctx)
	if errors.Is(err, pgx.ErrNoRows) {
		return DefaultSettings(), nil
	}
	if err != nil {
		return Settings{}, err
	}
	return mapSettings(row), nil
}

func (r *PostgresRepository) UpdateSettings(ctx context.Context, input UpdateSettingsInput) (Settings, error) {
	row, err := r.queries.UpdateStoreSettings(ctx, dbgen.UpdateStoreSettingsParams{
		StoreName:                  input.StoreName,
		ContactEmail:               input.ContactEmail,
		Currency:                   input.Currency,
		Timezone:                   input.Timezone,
		StandardShippingMinor:      input.StandardShippingMinor,
		FreeShippingThresholdMinor: input.FreeShippingThresholdMinor,
		LowStockThreshold:          input.LowStockThreshold,
		CodEnabled:                 input.CodEnabled,
		NotificationsEnabled:       input.NotificationsEnabled,
	})
	if err != nil {
		return Settings{}, err
	}
	return mapSettings(row), nil
}

func mapSettings(row dbgen.StoreSetting) Settings {
	return Settings{
		StoreName:                  row.StoreName,
		ContactEmail:               row.ContactEmail,
		Currency:                   row.Currency,
		Timezone:                   row.Timezone,
		StandardShippingMinor:      row.StandardShippingMinor,
		FreeShippingThresholdMinor: row.FreeShippingThresholdMinor,
		LowStockThreshold:          row.LowStockThreshold,
		CodEnabled:                 row.CodEnabled,
		NotificationsEnabled:       row.NotificationsEnabled,
		UpdatedAt:                  row.UpdatedAt.Time,
	}
}
