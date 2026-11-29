package store

import "time"

type ValidationError struct {
	Fields map[string]string
}

func (e *ValidationError) Error() string {
	return "validation failed"
}

type Settings struct {
	StoreName                  string    `json:"store_name"`
	ContactEmail               string    `json:"contact_email"`
	Currency                   string    `json:"currency"`
	Timezone                   string    `json:"timezone"`
	StandardShippingMinor      int64     `json:"standard_shipping_minor"`
	FreeShippingThresholdMinor int64     `json:"free_shipping_threshold_minor"`
	LowStockThreshold          int32     `json:"low_stock_threshold"`
	CodEnabled                 bool      `json:"cod_enabled"`
	NotificationsEnabled       bool      `json:"notifications_enabled"`
	UpdatedAt                  time.Time `json:"updated_at"`
}

type PublicConfig struct {
	StoreName                  string `json:"store_name"`
	ContactEmail               string `json:"contact_email"`
	Currency                   string `json:"currency"`
	StandardShippingMinor      int64  `json:"standard_shipping_minor"`
	FreeShippingThresholdMinor int64  `json:"free_shipping_threshold_minor"`
	CodEnabled                 bool   `json:"cod_enabled"`
}

type UpdateSettingsInput struct {
	StoreName                  string
	ContactEmail               string
	Currency                   string
	Timezone                   string
	StandardShippingMinor      int64
	FreeShippingThresholdMinor int64
	LowStockThreshold          int32
	CodEnabled                 bool
	NotificationsEnabled       bool
}

func DefaultSettings() Settings {
	return Settings{
		StoreName:                  "Vayro",
		ContactEmail:               "hello@vayro.example",
		Currency:                   "EGP",
		Timezone:                   "Africa/Cairo",
		StandardShippingMinor:      6500,
		FreeShippingThresholdMinor: 200000,
		LowStockThreshold:          10,
		CodEnabled:                 true,
		NotificationsEnabled:       true,
	}
}
