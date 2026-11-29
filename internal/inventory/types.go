package inventory

import (
	"errors"
	"time"
)

var (
	ErrVariantNotFound   = errors.New("variant not found")
	ErrInsufficientStock = errors.New("on_hand stock cannot be reduced below reserved quantity")
	ErrZeroAdjustment    = errors.New("inventory adjustment delta cannot be zero")
)

type ValidationError struct {
	Fields map[string]string
}

func (e *ValidationError) Error() string {
	return "validation failed"
}

type AdminInventoryItem struct {
	VariantID         string    `json:"variant_id"`
	ProductID         string    `json:"product_id"`
	ProductName       string    `json:"product_name"`
	ProductSlug       string    `json:"product_slug"`
	SKU               string    `json:"sku"`
	Color             string    `json:"color"`
	Size              string    `json:"size"`
	IsActive          bool      `json:"is_active"`
	OnHand            int32     `json:"on_hand"`
	Reserved          int32     `json:"reserved"`
	AvailableStock    int32     `json:"available_stock"`
	LowStockThreshold int32     `json:"low_stock_threshold"`
	UpdatedAt         time.Time `json:"updated_at"`
}

type Level struct {
	ID                string    `json:"id"`
	VariantID         string    `json:"variant_id"`
	OnHand            int32     `json:"on_hand"`
	Reserved          int32     `json:"reserved"`
	AvailableStock    int32     `json:"available_stock"`
	LowStockThreshold int32     `json:"low_stock_threshold"`
	UpdatedAt         time.Time `json:"updated_at"`
}

type AdjustInput struct {
	VariantID    string
	Delta        *int32
	SetOnHand    *int32
	MovementType string
	Reason       string
}
