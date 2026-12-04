import type { HttpClient } from '@/core/network';
import type { CustomersRepository } from '../domain/CustomersRepository';
import type { AdminCustomerListResponse } from '../domain/entities';

export class CustomersRepositoryImpl implements CustomersRepository {
  constructor(private readonly http: HttpClient) {}

  async getCustomers(search: string): Promise<AdminCustomerListResponse> {
    const { data } = await this.http.get<AdminCustomerListResponse>('/admin/customers', {
      params: { search: search || undefined },
    });
    return data;
  }
}
