import type { OrderDetail } from '@/core/domain';

export interface AccountRepository {
  getOrders(): Promise<OrderDetail[]>;
}
