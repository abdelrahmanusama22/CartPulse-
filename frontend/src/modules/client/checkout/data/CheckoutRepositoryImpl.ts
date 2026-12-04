import type { OrderDetail } from '@/core/domain';
import type { HttpClient } from '@/core/network';
import type { CheckoutRepository } from '../domain/CheckoutRepository';
import type { PlaceOrderPayload } from '../domain/entities';

export class CheckoutRepositoryImpl implements CheckoutRepository {
  constructor(private readonly http: HttpClient) {}

  async placeOrder(payload: PlaceOrderPayload, idempotencyKey: string): Promise<OrderDetail> {
    const { data } = await this.http.post<OrderDetail>('/storefront/checkouts', payload, {
      headers: {
        'Idempotency-Key': idempotencyKey,
      },
    });
    return data;
  }

  async getOrder(orderNumber: string): Promise<OrderDetail> {
    const { data } = await this.http.get<OrderDetail>(
      `/storefront/orders/${encodeURIComponent(orderNumber)}`
    );
    return data;
  }
}
