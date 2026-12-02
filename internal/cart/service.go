package cart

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

func (s *Service) GetCart(ctx context.Context, owner Owner) (CartResult, error) {
	return s.repo.GetCart(ctx, owner)
}

func (s *Service) AddItem(ctx context.Context, owner Owner, variantID string, quantity int32) (CartResult, error) {
	fields := make(map[string]string)
	if strings.TrimSpace(variantID) == "" {
		fields["variant_id"] = "Variant ID is required."
	}
	if quantity <= 0 || quantity > 50 {
		fields["quantity"] = "Quantity must be between 1 and 50."
	}
	if len(fields) > 0 {
		return CartResult{}, &ValidationError{Fields: fields}
	}
	return s.repo.AddItem(ctx, owner, strings.TrimSpace(variantID), quantity)
}

func (s *Service) UpdateItem(ctx context.Context, owner Owner, itemID string, quantity int32) (CartResult, error) {
	fields := make(map[string]string)
	if strings.TrimSpace(itemID) == "" {
		fields["item_id"] = "Item ID is required."
	}
	if quantity < 0 || quantity > 50 {
		fields["quantity"] = "Quantity must be between 0 and 50."
	}
	if len(fields) > 0 {
		return CartResult{}, &ValidationError{Fields: fields}
	}
	return s.repo.UpdateItem(ctx, owner, strings.TrimSpace(itemID), quantity)
}

func (s *Service) RemoveItem(ctx context.Context, owner Owner, itemID string) (CartResult, error) {
	if strings.TrimSpace(itemID) == "" {
		return CartResult{}, ErrItemNotFound
	}
	return s.repo.RemoveItem(ctx, owner, strings.TrimSpace(itemID))
}

func (s *Service) MergeGuestCartToUser(ctx context.Context, guestToken, userID string) error {
	guestToken = strings.TrimSpace(guestToken)
	userID = strings.TrimSpace(userID)
	if guestToken == "" || userID == "" {
		return nil
	}
	return s.repo.MergeGuestCartToUser(ctx, guestToken, userID)
}
