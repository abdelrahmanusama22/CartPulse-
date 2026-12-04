import type { OrderDetail } from '@/core/domain';
import type { HttpClient, ListResponse } from '@/core/network';
import type { AccountRepository } from '../domain/AccountRepository';

export class AccountRepositoryImpl implements AccountRepository {
  constructor(private readonly http: HttpClient) {}

  async getOrders(): Promise<OrderDetail[]> {
    const { data } = await this.http.get<ListResponse<OrderDetail>>('/account/orders');
    return data.data;
  }
}
