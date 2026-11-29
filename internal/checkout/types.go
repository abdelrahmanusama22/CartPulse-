package checkout

import (
	"errors"

	"vayro/backend/internal/cart"
)

var (
	ErrEmptyCart         = errors.New("shopping bag is empty")
	ErrInsufficientStock = errors.New("one or more items in your bag are out of stock")
	ErrItemUnavailable   = errors.New("an item in your bag is no longer available")
	ErrInvalidPromoCode  = errors.New("invalid discount code")
	ErrCODDisabled       = errors.New("cash on delivery is currently disabled")
)

type ValidationError struct {
	Fields map[string]string
}

func (e *ValidationError) Error() string {
	return "validation failed"
}

type StockConflictError struct {
	ProductName string
	SKU         string
	Available   int32
	Requested   int32
}

func (e *StockConflictError) Error() string {
	return ErrInsufficientStock.Error()
}

func (e *StockConflictError) Unwrap() error {
	return ErrInsufficientStock
}

type PlaceOrderInput struct {
	Owner          cart.Owner
	IdempotencyKey string
	Email          string
	FirstName      string
	LastName       string
	AddressLine1   string
	AddressLine2   string
	City           string
	PostalCode     string
	Country        string
	Phone          string
	PaymentMethod  string
	DiscountCode   string
}

type PricingSummary struct {
	SubtotalMinor int64
	DiscountMinor int64
	ShippingMinor int64
	TotalMinor    int64
	DiscountCode  string
}

// FinalizePricing computes authoritative shipping and total using default thresholds.
func FinalizePricing(subtotalMinor, discountMinor int64, discountCode string) PricingSummary {
	return FinalizePricingWithShipping(
		subtotalMinor,
		discountMinor,
		discountCode,
		cart.StandardShippingMinor,
		cart.FreeShippingThresholdMinor,
	)
}

// FinalizePricingWithShipping computes authoritative shipping and total using live store settings.
func FinalizePricingWithShipping(subtotalMinor, discountMinor int64, discountCode string, standardShipping, freeThreshold int64) PricingSummary {
	if discountMinor < 0 {
		discountMinor = 0
	}
	if discountMinor > subtotalMinor {
		discountMinor = subtotalMinor
	}
	netMerchandise := subtotalMinor - discountMinor
	shippingMinor := int64(0)
	if netMerchandise > 0 && netMerchandise < freeThreshold {
		shippingMinor = standardShipping
	}
	return PricingSummary{
		SubtotalMinor: subtotalMinor,
		DiscountMinor: discountMinor,
		ShippingMinor: shippingMinor,
		TotalMinor:    netMerchandise + shippingMinor,
		DiscountCode:  discountCode,
	}
}
