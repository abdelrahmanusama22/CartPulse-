package cart

import "errors"

const (
	CookieGuestCart            = "vayro_guest_cart"
	FreeShippingThresholdMinor = int64(200_000) // EGP 2,000
	StandardShippingMinor      = int64(8_000)   // EGP 80
)

var (
	ErrVariantNotFound   = errors.New("product variant not found")
	ErrItemNotFound      = errors.New("cart item not found")
	ErrInsufficientStock = errors.New("requested quantity exceeds available stock")
)

type ValidationError struct {
	Fields map[string]string
}

func (e *ValidationError) Error() string {
	return "validation failed"
}

type Owner struct {
	UserID     string
	GuestToken string
}

type Item struct {
	ID              string `json:"id"`
	VariantID       string `json:"variant_id"`
	ProductID       string `json:"product_id"`
	ProductName     string `json:"product_name"`
	ProductSlug     string `json:"product_slug"`
	SKU             string `json:"sku"`
	Color           string `json:"color"`
	Size            string `json:"size"`
	PriceMinor      int64  `json:"price_minor"`
	Quantity        int32  `json:"quantity"`
	LineTotalMinor  int64  `json:"line_total_minor"`
	AvailableStock  int32  `json:"available_stock"`
	PrimaryImageURL string `json:"primary_image_url"`
}

type Cart struct {
	ID                         string `json:"id"`
	Items                      []Item `json:"items"`
	ItemCount                  int32  `json:"item_count"`
	SubtotalMinor              int64  `json:"subtotal_minor"`
	ShippingMinor              int64  `json:"shipping_minor"`
	StandardShippingMinor      int64  `json:"standard_shipping_minor"`
	FreeShippingThresholdMinor int64  `json:"free_shipping_threshold_minor"`
	TotalMinor                 int64  `json:"total_minor"`
}

type CartResult struct {
	Cart             Cart
	NewGuestToken    string
	ClearGuestCookie bool
}

func CalculateTotals(items []Item) (itemCount int32, subtotalMinor, shippingMinor, totalMinor int64) {
	return CalculateTotalsWithShipping(items, StandardShippingMinor, FreeShippingThresholdMinor)
}

func CalculateTotalsWithShipping(items []Item, standardShipping, freeThreshold int64) (itemCount int32, subtotalMinor, shippingMinor, totalMinor int64) {
	for _, it := range items {
		itemCount += it.Quantity
		subtotalMinor += it.PriceMinor * int64(it.Quantity)
	}
	if subtotalMinor == 0 {
		return 0, 0, 0, 0
	}
	if subtotalMinor >= freeThreshold {
		shippingMinor = 0
	} else {
		shippingMinor = standardShipping
	}
	return itemCount, subtotalMinor, shippingMinor, subtotalMinor + shippingMinor
}
