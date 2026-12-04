import type { OrderSummary } from '@/core/domain';

export type AnalyticsRange = 7 | 30 | 90;

export interface DailyRevenuePoint {
  day: string;
  revenue_minor: number;
  previous_revenue_minor: number;
}

export interface CategorySales {
  category_name: string;
  revenue_minor: number;
  percentage: number;
}

export interface Bestseller {
  product_id: string;
  product_name: string;
  units_sold: number;
  revenue_minor: number;
  primary_image_url: string;
}

export interface OverviewReport {
  days: number;
  kpis: {
    total_revenue_minor: number;
    revenue_delta_pct: number | null;
    orders_count: number;
    orders_delta_pct: number | null;
    average_order_value_minor: number;
    aov_delta_pct: number | null;
    returning_customers_pct: number;
    returning_delta_pct: number | null;
  };
  daily_revenue: DailyRevenuePoint[];
  sales_by_category: CategorySales[];
  bestsellers: Bestseller[];
  recent_orders: OrderSummary[];
  unfulfilled_orders_count: number;
  low_stock_products_count: number;
}
