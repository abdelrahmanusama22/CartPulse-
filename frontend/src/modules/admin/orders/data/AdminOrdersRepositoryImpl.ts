import type { OrderDetail } from '@/core/domain';
import type { HttpClient } from '@/core/network';
import type { AdminOrdersRepository } from '../domain/AdminOrdersRepository';
import type {
  AdminOrderListResponse,
  AdminOrdersParams,
  UpdateOrderStatusPayload,
} from '../domain/entities';

export class AdminOrdersRepositoryImpl implements AdminOrdersRepository {
  constructor(private readonly http: HttpClient) {}

  async getOrders(params: AdminOrdersParams): Promise<AdminOrderListResponse> {
    const { data } = await this.http.get<AdminOrderListResponse>('/admin/orders', {
      params: {
        status: params.status,
        search: params.search || undefined,
        page: params.page,
        limit: params.limit,
      },
    });
    return data;
  }

  async getOrder(orderId: string): Promise<OrderDetail> {
    const { data } = await this.http.get<OrderDetail>(`/admin/orders/${orderId}`);
    return data;
  }

  async updateStatus({
    orderId,
    fulfillmentStatus,
    paymentStatus,
    note,
  }: UpdateOrderStatusPayload): Promise<OrderDetail> {
    const { data } = await this.http.patch<OrderDetail>(`/admin/orders/${orderId}/status`, {
      fulfillment_status: fulfillmentStatus,
      payment_status: paymentStatus,
      note,
    });
    return data;
  }
}
