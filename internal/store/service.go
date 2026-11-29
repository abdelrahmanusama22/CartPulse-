package store

import (
	"context"
	"net/mail"
	"strings"
)

type Service struct {
	repo Repository
}

func NewService(repo Repository) *Service {
	return &Service{repo: repo}
}

func (s *Service) GetSettings(ctx context.Context) (Settings, error) {
	return s.repo.GetSettings(ctx)
}

func (s *Service) GetPublicConfig(ctx context.Context) (PublicConfig, error) {
	settings, err := s.repo.GetSettings(ctx)
	if err != nil {
		return PublicConfig{}, err
	}
	return PublicConfig{
		StoreName:                  settings.StoreName,
		ContactEmail:               settings.ContactEmail,
		Currency:                   settings.Currency,
		StandardShippingMinor:      settings.StandardShippingMinor,
		FreeShippingThresholdMinor: settings.FreeShippingThresholdMinor,
		CodEnabled:                 settings.CodEnabled,
	}, nil
}

func (s *Service) UpdateSettings(ctx context.Context, input UpdateSettingsInput) (Settings, error) {
	fields := make(map[string]string)

	name := strings.TrimSpace(input.StoreName)
	if len(name) < 2 || len(name) > 80 {
		fields["store_name"] = "Store name must be between 2 and 80 characters."
	}

	email := strings.ToLower(strings.TrimSpace(input.ContactEmail))
	parsed, err := mail.ParseAddress(email)
	if email == "" || err != nil || parsed.Address != email || !strings.Contains(email, ".") {
		fields["contact_email"] = "Enter a valid contact email."
	}

	currency := strings.ToUpper(strings.TrimSpace(input.Currency))
	if currency != "EGP" && currency != "USD" {
		fields["currency"] = "Currency must be EGP or USD."
	}

	tz := strings.TrimSpace(input.Timezone)
	if tz == "" {
		tz = "Africa/Cairo"
	}

	if input.StandardShippingMinor < 0 {
		fields["standard_shipping_minor"] = "Standard shipping cannot be negative."
	}
	if input.FreeShippingThresholdMinor < 0 {
		fields["free_shipping_threshold_minor"] = "Free shipping threshold cannot be negative."
	}
	if input.LowStockThreshold < 0 || input.LowStockThreshold > 10000 {
		fields["low_stock_threshold"] = "Low-stock threshold must be between 0 and 10,000."
	}

	if len(fields) > 0 {
		return Settings{}, &ValidationError{Fields: fields}
	}

	input.StoreName = name
	input.ContactEmail = email
	input.Currency = currency
	input.Timezone = tz

	return s.repo.UpdateSettings(ctx, input)
}
