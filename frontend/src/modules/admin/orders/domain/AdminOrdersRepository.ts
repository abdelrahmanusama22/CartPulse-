import type { OrderDetail } from '@/core/domain';
import type {
  AdminOrderListResponse,
  AdminOrdersParams,
  UpdateOrderStatusPayload,
} from './entities';

export interface AdminOrdersRepository {
  getOrders(params: AdminOrdersParams): Promise<AdminOrderListResponse>;
  getOrder(orderId: string): Promise<OrderDetail>;
  updateStatus(payload: UpdateOrderStatusPayload): Promise<OrderDetail>;
}
