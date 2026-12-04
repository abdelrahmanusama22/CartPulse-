import type { OrderDetail } from '@/core/domain';
import type { PlaceOrderPayload } from './entities';

export interface CheckoutRepository {
  placeOrder(payload: PlaceOrderPayload, idempotencyKey: string): Promise<OrderDetail>;
  getOrder(orderNumber: string): Promise<OrderDetail>;
}
