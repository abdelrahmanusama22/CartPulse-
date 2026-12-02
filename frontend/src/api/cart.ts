import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';
import type { ListResponse } from '../types/catalog';

export interface ServerCartItem {
  id: string;
  variant_id: string;
  product_id: string;
  product_name: string;
  product_slug: string;
  sku: string;
  color: string;
  size: string;
  price_minor: number;
  quantity: number;
  line_total_minor: number;
  available_stock: number;
  primary_image_url: string;
}

export interface ServerCart {
  id: string;
  items: ServerCartItem[];
  item_count: number;
  subtotal_minor: number;
  shipping_minor: number;
  free_shipping_threshold_minor: number;
  total_minor: number;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  variant_id: string;
  product_name: string;
  sku: string;
  size: string | null;
  color: string | null;
  unit_price_minor: number;
  quantity: number;
  line_total_minor: number;
}

export interface OrderAddress {
  first_name: string;
  last_name: string;
  address_line1: string;
  address_line2: string | null;
  city: string;
  postal_code: string | null;
  country: string;
  phone: string;
}

export interface OrderEvent {
  id: string;
  event_type: string;
  note: string | null;
  actor_user_id: string | null;
  created_at: string;
}

export type PaymentMethod = 'cod' | 'card';
export type PaymentStatus = 'pending' | 'paid' | 'refunded';
export type FulfillmentStatus =
  | 'unfulfilled'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export interface OrderSummary {
  id: string;
  order_number: string;
  user_id?: string;
  customer_email: string;
  customer_name: string;
  customer_phone: string;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  fulfillment_status: FulfillmentStatus;
  subtotal_minor: number;
  shipping_minor: number;
  discount_minor: number;
  total_minor: number;
  discount_code?: string;
  created_at: string;
  updated_at: string;
}

export interface OrderDetail extends OrderSummary {
  items: OrderItem[];
  address?: OrderAddress;
  events: OrderEvent[];
}

export interface AdminOrderCounts {
  total: number;
  to_fulfill: number;
  processing: number;
  on_the_way: number;
  delivered: number;
  cancelled: number;
}

export interface AdminOrderListResponse {
  data: OrderSummary[];
  counts: AdminOrderCounts;
  pagination: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
    has_more: boolean;
  };
}

export interface PlaceOrderPayload {
  email: string;
  first_name: string;
  last_name: string;
  address_line1: string;
  address_line2?: string;
  city: string;
  postal_code?: string;
  country?: string;
  phone: string;
  payment_method: PaymentMethod;
  discount_code?: string;
}

export function resolveItemImage(item: Pick<ServerCartItem, 'primary_image_url' | 'product_name' | 'product_slug'>): string {
  if (
    item.primary_image_url &&
    !item.primary_image_url.startsWith('illustration:') &&
    !item.primary_image_url.includes('placehold.co')
  ) {
    return item.primary_image_url;
  }
  const text = `${item.product_name} ${item.product_slug}`.toLowerCase();
  if (text.includes('hoodie') || text.includes('fleece')) {
    return '/images/everyday-heavyweight-hoodie.jpg';
  }
  if (text.includes('pant') || text.includes('trouser') || text.includes('cargo')) {
    return '/images/relaxed-cargo-trouser.jpg';
  }
  if (text.includes('overshirt') || (text.includes('shirt') && !text.includes('t-shirt'))) {
    return '/images/studio-overshirt.jpg';
  }
  return '/images/essential-boxy-tee.jpg';
}

export function useServerCart(enabled = true) {
  return useQuery({
    queryKey: ['storefront', 'cart'],
    queryFn: async () => {
      const { data } = await apiClient.get<ServerCart>('/storefront/cart');
      return data;
    },
    enabled,
    staleTime: 0,
    refetchOnMount: 'always',
    retry: 0,
  });
}

export function useAddCartItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ variantId, quantity }: { variantId: string; quantity: number }) => {
      const { data } = await apiClient.post<ServerCart>('/storefront/cart/items', {
        variant_id: variantId,
        quantity,
      });
      return data;
    },
    onSuccess: (cart) => {
      queryClient.setQueryData(['storefront', 'cart'], cart);
    },
  });
}

export function useUpdateCartItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ itemId, quantity }: { itemId: string; quantity: number }) => {
      const { data } = await apiClient.patch<ServerCart>(`/storefront/cart/items/${itemId}`, {
        quantity,
      });
      return data;
    },
    onSuccess: (cart) => {
      queryClient.setQueryData(['storefront', 'cart'], cart);
    },
  });
}

export function useRemoveCartItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (itemId: string) => {
      const { data } = await apiClient.delete<ServerCart>(`/storefront/cart/items/${itemId}`);
      return data;
    },
    onSuccess: (cart) => {
      queryClient.setQueryData(['storefront', 'cart'], cart);
    },
  });
}

export function usePlaceOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      payload,
      idempotencyKey,
    }: {
      payload: PlaceOrderPayload;
      idempotencyKey: string;
    }) => {
      const { data } = await apiClient.post<OrderDetail>('/storefront/checkouts', payload, {
        headers: {
          'Idempotency-Key': idempotencyKey,
        },
      });
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['storefront', 'cart'] });
      queryClient.invalidateQueries({ queryKey: ['storefront', 'products'] });
      queryClient.invalidateQueries({ queryKey: ['account', 'orders'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
    },
  });
}

export function useStorefrontOrder(orderNumber: string | undefined) {
  return useQuery({
    queryKey: ['storefront', 'order', orderNumber],
    queryFn: async () => {
      const { data } = await apiClient.get<OrderDetail>(
        `/storefront/orders/${encodeURIComponent(orderNumber!)}`
      );
      return data;
    },
    enabled: Boolean(orderNumber),
    retry: 1,
  });
}

export function useAccountOrders(enabled: boolean) {
  return useQuery({
    queryKey: ['account', 'orders'],
    queryFn: async () => {
      const { data } = await apiClient.get<ListResponse<OrderDetail>>('/account/orders');
      return data.data;
    },
    enabled,
  });
}

export interface AdminOrdersParams {
  status: 'all' | FulfillmentStatus;
  search: string;
  page: number;
  limit: number;
}

export function useAdminOrders(params: AdminOrdersParams, enabled = true) {
  return useQuery({
    queryKey: ['admin', 'orders', params],
    queryFn: async () => {
      const { data } = await apiClient.get<AdminOrderListResponse>('/admin/orders', {
        params: {
          status: params.status,
          search: params.search || undefined,
          page: params.page,
          limit: params.limit,
        },
      });
      return data;
    },
    enabled,
    placeholderData: (prev) => prev,
  });
}

export function useAdminOrderDetail(orderId: string | null) {
  return useQuery({
    queryKey: ['admin', 'order', orderId],
    queryFn: async () => {
      const { data } = await apiClient.get<OrderDetail>(`/admin/orders/${orderId}`);
      return data;
    },
    enabled: Boolean(orderId),
  });
}

export function useUpdateAdminOrderStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      orderId,
      fulfillmentStatus,
      paymentStatus,
      note,
    }: {
      orderId: string;
      fulfillmentStatus?: FulfillmentStatus;
      paymentStatus?: PaymentStatus;
      note?: string;
    }) => {
      const { data } = await apiClient.patch<OrderDetail>(`/admin/orders/${orderId}/status`, {
        fulfillment_status: fulfillmentStatus,
        payment_status: paymentStatus,
        note,
      });
      return data;
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(['admin', 'order', updated.id], updated);
      queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
      queryClient.invalidateQueries({ queryKey: ['storefront', 'products'] });
    },
  });
}
