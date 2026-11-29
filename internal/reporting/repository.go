package reporting

import (
	"context"
	"math"
	"time"

	"github.com/jackc/pgx/v5/pgtype"

	"vayro/backend/internal/dbgen"
	"vayro/backend/internal/orders"
)

type Repository interface {
	GetOverview(ctx context.Context, days int) (OverviewReport, error)
}

type PostgresRepository struct {
	queries *dbgen.Queries
}

func NewRepository(queries *dbgen.Queries) Repository {
	return &PostgresRepository{queries: queries}
}

func (r *PostgresRepository) GetOverview(ctx context.Context, days int) (OverviewReport, error) {
	now := time.Now().UTC()
	endDay := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, time.UTC)
	startDay := endDay.AddDate(0, 0, -(days - 1))
	prevEndDay := startDay.AddDate(0, 0, -1)
	prevStartDay := prevEndDay.AddDate(0, 0, -(days - 1))

	curStart := pgtype.Timestamptz{Time: startDay, Valid: true}
	curEnd := pgtype.Timestamptz{Time: endDay.AddDate(0, 0, 1), Valid: true}
	prevStart := pgtype.Timestamptz{Time: prevStartDay, Valid: true}
	prevEnd := pgtype.Timestamptz{Time: startDay, Valid: true}

	curMetrics, err := r.queries.GetWindowRevenueMetrics(ctx, dbgen.GetWindowRevenueMetricsParams{
		StartAt: curStart,
		EndAt:   curEnd,
	})
	if err != nil {
		return OverviewReport{}, err
	}

	prevMetrics, err := r.queries.GetWindowRevenueMetrics(ctx, dbgen.GetWindowRevenueMetricsParams{
		StartAt: prevStart,
		EndAt:   prevEnd,
	})
	if err != nil {
		return OverviewReport{}, err
	}

	curSeries, err := r.queries.ListDailyRevenueSeries(ctx, dbgen.ListDailyRevenueSeriesParams{
		StartDate: pgtype.Date{Time: startDay, Valid: true},
		EndDate:   pgtype.Date{Time: endDay, Valid: true},
	})
	if err != nil {
		return OverviewReport{}, err
	}

	prevSeries, err := r.queries.ListDailyRevenueSeries(ctx, dbgen.ListDailyRevenueSeriesParams{
		StartDate: pgtype.Date{Time: prevStartDay, Valid: true},
		EndDate:   pgtype.Date{Time: prevEndDay, Valid: true},
	})
	if err != nil {
		return OverviewReport{}, err
	}

	catRows, err := r.queries.ListCategorySalesWindow(ctx, dbgen.GetWindowRevenueMetricsParams{
		StartAt: curStart,
		EndAt:   curEnd,
	})
	if err != nil {
		return OverviewReport{}, err
	}

	bestsellerRows, err := r.queries.ListTopBestsellersWindow(ctx, dbgen.GetWindowRevenueMetricsParams{
		StartAt: curStart,
		EndAt:   curEnd,
	})
	if err != nil {
		return OverviewReport{}, err
	}

	recentRows, err := r.queries.ListRecentOrdersSummary(ctx)
	if err != nil {
		return OverviewReport{}, err
	}

	alerts, err := r.queries.GetOverviewAlertCounts(ctx)
	if err != nil {
		return OverviewReport{}, err
	}

	curAOV := int64(0)
	if curMetrics.OrdersCount > 0 {
		curAOV = curMetrics.TotalRevenueMinor / int64(curMetrics.OrdersCount)
	}
	prevAOV := int64(0)
	if prevMetrics.OrdersCount > 0 {
		prevAOV = prevMetrics.TotalRevenueMinor / int64(prevMetrics.OrdersCount)
	}

	curReturningPct := 0.0
	if curMetrics.DistinctCustomers > 0 {
		curReturningPct = round1(float64(curMetrics.ReturningCustomers) * 100 / float64(curMetrics.DistinctCustomers))
	}
	prevReturningPct := 0.0
	if prevMetrics.DistinctCustomers > 0 {
		prevReturningPct = round1(float64(prevMetrics.ReturningCustomers) * 100 / float64(prevMetrics.DistinctCustomers))
	}

	daily := make([]DailyRevenuePoint, 0, len(curSeries))
	for i, pt := range curSeries {
		prevVal := int64(0)
		if i < len(prevSeries) {
			prevVal = prevSeries[i].RevenueMinor
		}
		daily = append(daily, DailyRevenuePoint{
			Day:                  pt.Day,
			RevenueMinor:         pt.RevenueMinor,
			PreviousRevenueMinor: prevVal,
		})
	}

	var totalCatRev int64
	for _, c := range catRows {
		totalCatRev += c.RevenueMinor
	}
	categories := make([]CategorySales, 0, len(catRows))
	for _, c := range catRows {
		pct := 0.0
		if totalCatRev > 0 {
			pct = round1(float64(c.RevenueMinor) * 100 / float64(totalCatRev))
		}
		categories = append(categories, CategorySales{
			CategoryName: c.CategoryName,
			RevenueMinor: c.RevenueMinor,
			Percentage:   pct,
		})
	}

	bestsellers := make([]Bestseller, 0, len(bestsellerRows))
	for _, b := range bestsellerRows {
		bestsellers = append(bestsellers, Bestseller{
			ProductID:       b.ProductID.String(),
			ProductName:     b.ProductName,
			UnitsSold:       b.UnitsSold,
			RevenueMinor:    b.RevenueMinor,
			PrimaryImageURL: b.PrimaryImageUrl,
		})
	}

	recent := make([]orders.OrderSummary, 0, len(recentRows))
	for _, o := range recentRows {
		recent = append(recent, orders.MapOrderSummary(o))
	}

	return OverviewReport{
		Days: days,
		KPIs: OverviewKPIs{
			TotalRevenueMinor:      curMetrics.TotalRevenueMinor,
			RevenueDeltaPct:        percentDelta(float64(curMetrics.TotalRevenueMinor), float64(prevMetrics.TotalRevenueMinor)),
			OrdersCount:            curMetrics.OrdersCount,
			OrdersDeltaPct:         percentDelta(float64(curMetrics.OrdersCount), float64(prevMetrics.OrdersCount)),
			AverageOrderValueMinor: curAOV,
			AOVDeltaPct:            percentDelta(float64(curAOV), float64(prevAOV)),
			ReturningCustomersPct:  curReturningPct,
			ReturningDeltaPct:      percentDelta(curReturningPct, prevReturningPct),
		},
		DailyRevenue:           daily,
		SalesByCategory:        categories,
		Bestsellers:            bestsellers,
		RecentOrders:           recent,
		UnfulfilledOrdersCount: alerts.UnfulfilledOrdersCount,
		LowStockProductsCount:  alerts.LowStockProductsCount,
	}, nil
}

func percentDelta(current, previous float64) *float64 {
	if previous == 0 {
		return nil
	}
	v := round1(((current - previous) / previous) * 100)
	return &v
}

func round1(v float64) float64 {
	return math.Round(v*10) / 10
}
