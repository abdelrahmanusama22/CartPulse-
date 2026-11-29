package orders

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

func (s *Service) GetByNumber(ctx context.Context, orderNumber string) (OrderDetail, error) {
	num := strings.TrimPrefix(strings.ToUpper(strings.TrimSpace(orderNumber)), "#")
	if num == "" {
		return OrderDetail{}, ErrOrderNotFound
	}
	return s.repo.GetByNumber(ctx, num)
}

func (s *Service) GetByID(ctx context.Context, id string) (OrderDetail, error) {
	if strings.TrimSpace(id) == "" {
		return OrderDetail{}, ErrOrderNotFound
	}
	return s.repo.GetByID(ctx, strings.TrimSpace(id))
}

func (s *Service) ListByUserID(ctx context.Context, userID string) ([]OrderDetail, error) {
	return s.repo.ListByUserID(ctx, userID)
}

func (s *Service) ListAdminOrders(ctx context.Context, filter AdminOrderFilter) (AdminOrderListResult, error) {
	switch filter.Status {
	case "", "all", "unfulfilled", "processing", "shipped", "delivered", "cancelled":
	default:
		filter.Status = "all"
	}
	if filter.Page < 1 {
		filter.Page = 1
	}
	if filter.Limit < 1 {
		filter.Limit = 20
	}
	if filter.Limit > 100 {
		filter.Limit = 100
	}
	filter.Search = strings.TrimSpace(filter.Search)
	return s.repo.ListAdminOrders(ctx, filter)
}

func (s *Service) UpdateOrderStatus(ctx context.Context, input UpdateOrderStatusInput) (OrderDetail, error) {
	fields := make(map[string]string)

	if input.FulfillmentStatus == "" && input.PaymentStatus == "" {
		fields["fulfillment_status"] = "Provide fulfillment_status or payment_status."
	}
	if input.FulfillmentStatus != "" {
		switch input.FulfillmentStatus {
		case "unfulfilled", "processing", "shipped", "delivered", "cancelled":
		default:
			fields["fulfillment_status"] = "Invalid fulfillment status."
		}
	}
	if input.PaymentStatus != "" {
		switch input.PaymentStatus {
		case "pending", "paid", "refunded":
		default:
			fields["payment_status"] = "Invalid payment status."
		}
	}
	if len(fields) > 0 {
		return OrderDetail{}, &ValidationError{Fields: fields}
	}

	input.Note = strings.TrimSpace(input.Note)
	return s.repo.UpdateOrderStatus(ctx, input)
}
