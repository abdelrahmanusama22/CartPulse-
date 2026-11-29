package discounts

import (
	"errors"
	"fmt"
	"time"
)

var (
	ErrDiscountNotFound  = errors.New("discount code not found")
	ErrDiscountDuplicate = errors.New("a discount with this code already exists")
	ErrDiscountInactive  = errors.New("this discount code is currently paused")
	ErrDiscountExhausted = errors.New("this discount code has reached its usage limit")
	ErrMinOrderNotMet    = errors.New("minimum order amount not met for this discount")
)

type ValidationError struct {
	Fields map[string]string
}

func (e *ValidationError) Error() string {
	return "validation failed"
}

type MinOrderError struct {
	MinOrderMinor int64
}

func (e *MinOrderError) Error() string {
	return fmt.Sprintf("Minimum order of EGP %d required for this code.", e.MinOrderMinor/100)
}

func (e *MinOrderError) Unwrap() error {
	return ErrMinOrderNotMet
}

type Discount struct {
	ID            string    `json:"id"`
	Code          string    `json:"code"`
	DiscountType  string    `json:"discount_type"`
	Value         int64     `json:"value"`
	MinOrderMinor int64     `json:"min_order_minor"`
	MaxUses       *int32    `json:"max_uses"`
	UsedCount     int32     `json:"used_count"`
	Status        string    `json:"status"`
	Label         string    `json:"label"`
	CreatedAt     time.Time `json:"created_at"`
	UpdatedAt     time.Time `json:"updated_at"`
}

type CreateDiscountInput struct {
	Code          string
	DiscountType  string
	Value         int64
	MinOrderMinor int64
	MaxUses       *int32
	Status        string
}

type ValidateResult struct {
	Code          string `json:"code"`
	DiscountType  string `json:"discount_type"`
	Value         int64  `json:"value"`
	DiscountMinor int64  `json:"discount_minor"`
	Label         string `json:"label"`
	MinOrderMinor int64  `json:"min_order_minor"`
}

// FormatLabel builds a human-readable offer label like "10% off" or "EGP 100 off".
func FormatLabel(discountType string, value int64) string {
	if discountType == "percentage" {
		return fmt.Sprintf("%d%% off", value)
	}
	return fmt.Sprintf("EGP %d off", value/100)
}

// Evaluate computes the discount amount in minor units and validates status, usage limits, and min subtotal.
func Evaluate(d Discount, subtotalMinor int64) (int64, string, error) {
	if d.Status != "active" {
		return 0, "", ErrDiscountInactive
	}
	if d.MaxUses != nil && d.UsedCount >= *d.MaxUses {
		return 0, "", ErrDiscountExhausted
	}
	if subtotalMinor < d.MinOrderMinor {
		return 0, "", &MinOrderError{MinOrderMinor: d.MinOrderMinor}
	}

	var amount int64
	switch d.DiscountType {
	case "percentage":
		amount = (subtotalMinor*d.Value + 50) / 100
	case "fixed":
		amount = d.Value
	default:
		return 0, "", ErrDiscountNotFound
	}
	if amount > subtotalMinor {
		amount = subtotalMinor
	}
	if amount < 0 {
		amount = 0
	}
	return amount, FormatLabel(d.DiscountType, d.Value), nil
}
