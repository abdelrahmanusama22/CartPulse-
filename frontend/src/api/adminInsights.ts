import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';
import type { ListResponse } from '../types/catalog';
import type { OrderSummary } from './cart';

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

export interface AdminInventoryItem {
  variant_id: string;
  product_id: string;
  product_name: string;
  product_slug: string;
  sku: string;
  color: string;
  size: string;
  is_active: boolean;
  on_hand: number;
  reserved: number;
  available_stock: number;
  low_stock_threshold: number;
  updated_at: string;
}

export interface AdminCustomer {
  id: string;
  full_name: string;
  email: string;
  city: string;
  country: string;
  orders_count: number;
  total_spent_minor: number;
  created_at: string;
}

export interface AdminDiscount {
  id: string;
  code: string;
  discount_type: 'percentage' | 'fixed';
  value: number;
  min_order_minor: number;
  max_uses: number | null;
  used_count: number;
  status: 'active' | 'paused';
  label: string;
  created_at: string;
  updated_at: string;
}

export interface CreateDiscountPayload {
  code: string;
  discount_type: 'percentage' | 'fixed';
  value: number;
  min_order_minor: number;
  max_uses: number | null;
  status: 'active' | 'paused';
}

export interface DiscountValidationResponse {
  code: string;
  discount_type: 'percentage' | 'fixed';
  value: number;
  discount_minor: number;
  label: string;
  min_order_minor: number;
}

export function useAdminOverview(days: 7 | 30 | 90, enabled = true) {
  return useQuery({
    queryKey: ['admin', 'analytics', 'overview', days],
    enabled,
    queryFn: async () => {
      const { data } = await apiClient.get<OverviewReport>('/admin/analytics/overview', {
        params: { days },
      });
      return data;
    },
  });
}

export function useAdminInventory() {
  return useQuery({
    queryKey: ['admin', 'inventory'],
    queryFn: async () => {
      const { data } = await apiClient.get<ListResponse<AdminInventoryItem>>('/admin/inventory');
      return data.data;
    },
  });
}

export function useAdminCustomers(search: string, enabled = true) {
  return useQuery({
    queryKey: ['admin', 'customers', search],
    enabled,
    queryFn: async () => {
      const { data } = await apiClient.get<{ data: AdminCustomer[]; total: number }>(
        '/admin/customers',
        { params: { search: search || undefined } }
      );
      return data;
    },
    placeholderData: (prev) => prev,
  });
}

export function useAdminDiscounts() {
  return useQuery({
    queryKey: ['admin', 'discounts'],
    queryFn: async () => {
      const { data } = await apiClient.get<ListResponse<AdminDiscount>>('/admin/discounts');
      return data.data;
    },
  });
}

export function useCreateAdminDiscount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateDiscountPayload) => {
      const { data } = await apiClient.post<AdminDiscount>('/admin/discounts', payload);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'discounts'] });
    },
  });
}

export function useToggleDiscountStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: 'active' | 'paused' }) => {
      const { data } = await apiClient.patch<AdminDiscount>(`/admin/discounts/${id}/status`, {
        status,
      });
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'discounts'] });
    },
  });
}

export function useValidateStorefrontDiscount() {
  return useMutation({
    mutationFn: async ({ code, subtotalMinor }: { code: string; subtotalMinor: number }) => {
      const { data } = await apiClient.post<DiscountValidationResponse>(
        '/storefront/discounts/validate',
        {
          code,
          subtotal_minor: subtotalMinor,
        }
      );
      return data;
    },
  });
}
