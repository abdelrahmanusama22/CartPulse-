package checkout

import (
	"context"
	"net/mail"
	"strings"

	"vayro/backend/internal/orders"
)

type Service struct {
	repo Repository
}

func NewService(repo Repository) *Service {
	return &Service{repo: repo}
}

func (s *Service) PlaceOrder(ctx context.Context, input PlaceOrderInput) (orders.OrderDetail, bool, error) {
	fields := validatePlaceOrder(input)
	if len(fields) > 0 {
		return orders.OrderDetail{}, false, &ValidationError{Fields: fields}
	}

	input.Email = strings.ToLower(strings.TrimSpace(input.Email))
	input.FirstName = strings.TrimSpace(input.FirstName)
	input.LastName = strings.TrimSpace(input.LastName)
	input.AddressLine1 = strings.TrimSpace(input.AddressLine1)
	input.AddressLine2 = strings.TrimSpace(input.AddressLine2)
	input.City = strings.TrimSpace(input.City)
	input.PostalCode = strings.TrimSpace(input.PostalCode)
	input.Phone = strings.TrimSpace(input.Phone)
	input.IdempotencyKey = strings.TrimSpace(input.IdempotencyKey)
	input.DiscountCode = strings.ToUpper(strings.TrimSpace(input.DiscountCode))
	if strings.TrimSpace(input.Country) == "" {
		input.Country = "Egypt"
	}

	return s.repo.PlaceOrder(ctx, input)
}

func validatePlaceOrder(input PlaceOrderInput) map[string]string {
	fields := make(map[string]string)

	email := strings.ToLower(strings.TrimSpace(input.Email))
	parsed, err := mail.ParseAddress(email)
	if email == "" || err != nil || parsed.Address != email || !strings.Contains(email, ".") {
		fields["email"] = "Enter a valid email address."
	}

	if len(strings.TrimSpace(input.FirstName)) < 1 {
		fields["first_name"] = "First name is required."
	}
	if len(strings.TrimSpace(input.LastName)) < 1 {
		fields["last_name"] = "Last name is required."
	}
	if len(strings.TrimSpace(input.AddressLine1)) < 4 {
		fields["address_line1"] = "Street address is required."
	}
	if len(strings.TrimSpace(input.City)) < 2 {
		fields["city"] = "City is required."
	}
	if len(strings.TrimSpace(input.Phone)) < 7 {
		fields["phone"] = "Enter a valid phone number."
	}
	if input.PaymentMethod != "cod" && input.PaymentMethod != "card" {
		fields["payment_method"] = "Select cash on delivery or card."
	}

	return fields
}
