package reporting

import "vayro/backend/internal/orders"

type DailyRevenuePoint struct {
	Day                  string `json:"day"`
	RevenueMinor         int64  `json:"revenue_minor"`
	PreviousRevenueMinor int64  `json:"previous_revenue_minor"`
}

type CategorySales struct {
	CategoryName string  `json:"category_name"`
	RevenueMinor int64   `json:"revenue_minor"`
	Percentage   float64 `json:"percentage"`
}

type Bestseller struct {
	ProductID       string `json:"product_id"`
	ProductName     string `json:"product_name"`
	UnitsSold       int32  `json:"units_sold"`
	RevenueMinor    int64  `json:"revenue_minor"`
	PrimaryImageURL string `json:"primary_image_url"`
}

type OverviewKPIs struct {
	TotalRevenueMinor      int64    `json:"total_revenue_minor"`
	RevenueDeltaPct        *float64 `json:"revenue_delta_pct"`
	OrdersCount            int32    `json:"orders_count"`
	OrdersDeltaPct         *float64 `json:"orders_delta_pct"`
	AverageOrderValueMinor int64    `json:"average_order_value_minor"`
	AOVDeltaPct            *float64 `json:"aov_delta_pct"`
	ReturningCustomersPct  float64  `json:"returning_customers_pct"`
	ReturningDeltaPct      *float64 `json:"returning_delta_pct"`
}

type OverviewReport struct {
	Days                   int                   `json:"days"`
	KPIs                   OverviewKPIs          `json:"kpis"`
	DailyRevenue           []DailyRevenuePoint   `json:"daily_revenue"`
	SalesByCategory        []CategorySales       `json:"sales_by_category"`
	Bestsellers            []Bestseller          `json:"bestsellers"`
	RecentOrders           []orders.OrderSummary `json:"recent_orders"`
	UnfulfilledOrdersCount int32                 `json:"unfulfilled_orders_count"`
	LowStockProductsCount  int32                 `json:"low_stock_products_count"`
}
