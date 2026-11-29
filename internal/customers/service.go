package customers

import "context"

type Service struct {
	repo Repository
}

func NewService(repo Repository) *Service {
	return &Service{repo: repo}
}

func (s *Service) ListAdminCustomers(ctx context.Context, search string) ([]AdminCustomer, error) {
	return s.repo.ListAdminCustomers(ctx, search)
}
