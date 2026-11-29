package reporting

import "context"

type Service struct {
	repo Repository
}

func NewService(repo Repository) *Service {
	return &Service{repo: repo}
}

func (s *Service) GetOverview(ctx context.Context, days int) (OverviewReport, error) {
	switch days {
	case 7, 30, 90:
	default:
		days = 30
	}
	return s.repo.GetOverview(ctx, days)
}
