import type { FulfillmentStatus, OrderSummary, PaymentStatus } from '@/core/domain';
import type { PagePagination } from '@/core/network';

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
  pagination: PagePagination;
}

export interface AdminOrdersParams {
  status: 'all' | FulfillmentStatus;
  search: string;
  page: number;
  limit: number;
}

export interface UpdateOrderStatusPayload {
  orderId: string;
  fulfillmentStatus?: FulfillmentStatus;
  paymentStatus?: PaymentStatus;
  note?: string;
}
