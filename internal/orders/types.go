package orders

import (
	"errors"
	"time"
)

var (
	ErrOrderNotFound = errors.New("order not found")
)

type ValidationError struct {
	Fields map[string]string
}

func (e *ValidationError) Error() string {
	return "validation failed"
}

type OrderItem struct {
	ID             string  `json:"id"`
	OrderID        string  `json:"order_id"`
	ProductID      string  `json:"product_id"`
	VariantID      string  `json:"variant_id"`
	ProductName    string  `json:"product_name"`
	SKU            string  `json:"sku"`
	Size           *string `json:"size"`
	Color          *string `json:"color"`
	UnitPriceMinor int64   `json:"unit_price_minor"`
	Quantity       int32   `json:"quantity"`
	LineTotalMinor int64   `json:"line_total_minor"`
}

type OrderAddress struct {
	FirstName    string  `json:"first_name"`
	LastName     string  `json:"last_name"`
	AddressLine1 string  `json:"address_line1"`
	AddressLine2 *string `json:"address_line2"`
	City         string  `json:"city"`
	PostalCode   *string `json:"postal_code"`
	Country      string  `json:"country"`
	Phone        string  `json:"phone"`
}

type OrderEvent struct {
	ID          string    `json:"id"`
	EventType   string    `json:"event_type"`
	Note        *string   `json:"note"`
	ActorUserID *string   `json:"actor_user_id"`
	CreatedAt   time.Time `json:"created_at"`
}

type OrderSummary struct {
	ID                string    `json:"id"`
	OrderNumber       string    `json:"order_number"`
	UserID            *string   `json:"user_id,omitempty"`
	CustomerEmail     string    `json:"customer_email"`
	CustomerName      string    `json:"customer_name"`
	CustomerPhone     string    `json:"customer_phone"`
	PaymentMethod     string    `json:"payment_method"`
	PaymentStatus     string    `json:"payment_status"`
	FulfillmentStatus string    `json:"fulfillment_status"`
	SubtotalMinor     int64     `json:"subtotal_minor"`
	ShippingMinor     int64     `json:"shipping_minor"`
	DiscountMinor     int64     `json:"discount_minor"`
	TotalMinor        int64     `json:"total_minor"`
	DiscountCode      *string   `json:"discount_code,omitempty"`
	CreatedAt         time.Time `json:"created_at"`
	UpdatedAt         time.Time `json:"updated_at"`
}

type OrderDetail struct {
	OrderSummary
	Items   []OrderItem   `json:"items"`
	Address *OrderAddress `json:"address,omitempty"`
	Events  []OrderEvent  `json:"events"`
}

type AdminOrderCounts struct {
	Total      int32 `json:"total"`
	ToFulfill  int32 `json:"to_fulfill"`
	Processing int32 `json:"processing"`
	OnTheWay   int32 `json:"on_the_way"`
	Delivered  int32 `json:"delivered"`
	Cancelled  int32 `json:"cancelled"`
}

type AdminOrderPagination struct {
	Page       int32 `json:"page"`
	Limit      int32 `json:"limit"`
	Total      int32 `json:"total"`
	TotalPages int32 `json:"total_pages"`
	HasMore    bool  `json:"has_more"`
}

type AdminOrderListResult struct {
	Data       []OrderSummary       `json:"data"`
	Counts     AdminOrderCounts     `json:"counts"`
	Pagination AdminOrderPagination `json:"pagination"`
}

type AdminOrderFilter struct {
	Status string
	Search string
	Page   int32
	Limit  int32
}

type UpdateOrderStatusInput struct {
	OrderID           string
	FulfillmentStatus string
	PaymentStatus     string
	Note              string
	ActorUserID       string
}
