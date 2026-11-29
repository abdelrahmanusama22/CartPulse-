package customers

import "time"

type AdminCustomer struct {
	ID              string    `json:"id"`
	FullName        string    `json:"full_name"`
	Email           string    `json:"email"`
	City            string    `json:"city"`
	Country         string    `json:"country"`
	OrdersCount     int32     `json:"orders_count"`
	TotalSpentMinor int64     `json:"total_spent_minor"`
	CreatedAt       time.Time `json:"created_at"`
}
