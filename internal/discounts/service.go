package discounts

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

func (s *Service) List(ctx context.Context) ([]Discount, error) {
	return s.repo.List(ctx)
}

func (s *Service) Create(ctx context.Context, input CreateDiscountInput) (Discount, error) {
	fields := make(map[string]string)

	code := strings.ToUpper(strings.TrimSpace(input.Code))
	if len(code) < 3 || len(code) > 40 || strings.ContainsAny(code, " \t\r\n") {
		fields["code"] = "Code must be 3–40 characters with no spaces."
	}

	if input.DiscountType != "percentage" && input.DiscountType != "fixed" {
		fields["discount_type"] = "Discount type must be percentage or fixed."
	}

	if input.Value <= 0 {
		fields["value"] = "Discount value must be greater than 0."
	} else if input.DiscountType == "percentage" && input.Value > 90 {
		fields["value"] = "Percentage discount cannot exceed 90%."
	}

	if input.MinOrderMinor < 0 {
		fields["min_order_minor"] = "Minimum order cannot be negative."
	}
	if input.MaxUses != nil && *input.MaxUses <= 0 {
		fields["max_uses"] = "Max uses must be greater than 0."
	}

	status := input.Status
	if status == "" {
		status = "active"
	}
	if status != "active" && status != "paused" {
		fields["status"] = "Status must be active or paused."
	}

	if len(fields) > 0 {
		return Discount{}, &ValidationError{Fields: fields}
	}

	input.Code = code
	input.Status = status
	return s.repo.Create(ctx, input)
}

func (s *Service) UpdateStatus(ctx context.Context, id, status string) (Discount, error) {
	if status != "active" && status != "paused" {
		return Discount{}, &ValidationError{Fields: map[string]string{
			"status": "Status must be active or paused.",
		}}
	}
	return s.repo.UpdateStatus(ctx, strings.TrimSpace(id), status)
}

func (s *Service) ValidateCode(ctx context.Context, rawCode string, subtotalMinor int64) (ValidateResult, error) {
	code := strings.ToUpper(strings.TrimSpace(rawCode))
	if code == "" {
		return ValidateResult{}, &ValidationError{Fields: map[string]string{
			"code": "Enter a discount code.",
		}}
	}
	if subtotalMinor < 0 {
		subtotalMinor = 0
	}

	discount, err := s.repo.GetByCode(ctx, code)
	if err != nil {
		return ValidateResult{}, err
	}

	amount, label, err := Evaluate(discount, subtotalMinor)
	if err != nil {
		return ValidateResult{}, err
	}

	return ValidateResult{
		Code:          discount.Code,
		DiscountType:  discount.DiscountType,
		Value:         discount.Value,
		DiscountMinor: amount,
		Label:         label,
		MinOrderMinor: discount.MinOrderMinor,
	}, nil
}
