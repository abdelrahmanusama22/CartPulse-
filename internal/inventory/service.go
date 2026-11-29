package inventory

import (
	"context"
	"strings"
)

type Service struct {
	repo Repository
}

func NewService(repo Repository) *Service {
	return &Service{repo: repo}
}

func (s *Service) ListAdminInventory(ctx context.Context) ([]AdminInventoryItem, error) {
	return s.repo.ListAdminInventory(ctx)
}

func (s *Service) AdjustVariantStock(ctx context.Context, input AdjustInput) (Level, error) {
	fields := make(map[string]string)

	if strings.TrimSpace(input.VariantID) == "" {
		fields["variant_id"] = "Variant ID is required."
	}
	if input.Delta == nil && input.SetOnHand == nil {
		fields["delta"] = "Provide either delta or set_on_hand."
	}
	if input.SetOnHand != nil && *input.SetOnHand < 0 {
		fields["set_on_hand"] = "Stock cannot be negative."
	}
	if input.Delta != nil && *input.Delta == 0 {
		fields["delta"] = "Adjustment delta must be non-zero."
	}
	if input.MovementType != "" && input.MovementType != "restock" && input.MovementType != "adjustment" {
		fields["movement_type"] = "Movement type must be restock or adjustment."
	}
	if len(fields) > 0 {
		return Level{}, &ValidationError{Fields: fields}
	}

	input.Reason = strings.TrimSpace(input.Reason)
	return s.repo.AdjustVariantStock(ctx, input)
}
