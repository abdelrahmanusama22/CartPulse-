package catalog

import (
	"errors"
	"time"
)

var (
	ErrProductNotFound  = errors.New("product not found")
	ErrCategoryNotFound = errors.New("category not found")
	ErrDuplicateSKU     = errors.New("a variant with this SKU already exists")
)

type ValidationError struct {
	Fields map[string]string
}

func (e *ValidationError) Error() string {
	return "validation failed"
}

type Category struct {
	ID          string    `json:"id"`
	Name        string    `json:"name"`
	Slug        string    `json:"slug"`
	Description *string   `json:"description"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

type Collection struct {
	ID          string    `json:"id"`
	Name        string    `json:"name"`
	Slug        string    `json:"slug"`
	Description *string   `json:"description"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

type ProductVariant struct {
	ID             string `json:"id"`
	ProductID      string `json:"product_id"`
	SKU            string `json:"sku"`
	Color          string `json:"color"`
	Size           string `json:"size"`
	IsActive       bool   `json:"is_active"`
	OnHand         int32  `json:"on_hand"`
	Reserved       int32  `json:"reserved"`
	AvailableStock int32  `json:"available_stock"`
}

type ProductImage struct {
	ID        string    `json:"id"`
	ProductID string    `json:"product_id"`
	ImageURL  string    `json:"image_url"`
	AltText   *string   `json:"alt_text"`
	SortOrder int32     `json:"sort_order"`
	IsPrimary bool      `json:"is_primary"`
	CreatedAt time.Time `json:"created_at"`
}

type Product struct {
	ID           string           `json:"id"`
	CategoryID   string           `json:"category_id"`
	CategoryName string           `json:"category_name,omitempty"`
	CollectionID *string          `json:"collection_id"`
	Name         string           `json:"name"`
	Slug         string           `json:"slug"`
	Description  *string          `json:"description"`
	PriceMinor   int64            `json:"price_minor"`
	Status       string           `json:"status"`
	Variants     []ProductVariant `json:"variants"`
	Images       []ProductImage   `json:"images"`
	CreatedAt    time.Time        `json:"created_at"`
	UpdatedAt    time.Time        `json:"updated_at"`
}

type AdminProduct struct {
	ID              string           `json:"id"`
	CategoryID      string           `json:"category_id"`
	CategoryName    string           `json:"category_name"`
	CollectionID    *string          `json:"collection_id"`
	CollectionName  string           `json:"collection_name,omitempty"`
	Name            string           `json:"name"`
	Slug            string           `json:"slug"`
	Description     *string          `json:"description"`
	PriceMinor      int64            `json:"price_minor"`
	Status          string           `json:"status"`
	PrimarySKU      string           `json:"primary_sku"`
	VariantsCount   int32            `json:"variants_count"`
	AvailableStock  int32            `json:"available_stock"`
	PrimaryImageURL string           `json:"primary_image_url"`
	Variants        []ProductVariant `json:"variants"`
	Images          []ProductImage   `json:"images"`
	CreatedAt       time.Time        `json:"created_at"`
	UpdatedAt       time.Time        `json:"updated_at"`
}

type AdminProductCounts struct {
	Total    int32 `json:"total"`
	Active   int32 `json:"active"`
	Draft    int32 `json:"draft"`
	Archived int32 `json:"archived"`
}

type AdminPagePagination struct {
	Page       int32 `json:"page"`
	Limit      int32 `json:"limit"`
	Total      int32 `json:"total"`
	TotalPages int32 `json:"total_pages"`
	HasMore    bool  `json:"has_more"`
}

type AdminProductListResult struct {
	Data       []AdminProduct      `json:"data"`
	Counts     AdminProductCounts  `json:"counts"`
	Pagination AdminPagePagination `json:"pagination"`
}

type AdminListFilter struct {
	Status string
	Search string
	Sort   string
	Page   int32
	Limit  int32
}

type CreateAdminProductInput struct {
	Name           string
	Description    string
	CategoryID     string
	CollectionID   *string
	PriceMinor     int64
	Status         string
	SKU            string
	Color          string
	Sizes          []string
	AvailableStock int32
	ImageURL       string
	AltText        string
}

type UpdateAdminProductInput struct {
	ID             string
	Name           string
	Description    string
	CategoryID     string
	CollectionID   *string
	PriceMinor     int64
	Status         string
	SKU            string
	Color          string
	Sizes          []string
	AvailableStock *int32
	ImageURL       *string
	AltText        string
}
