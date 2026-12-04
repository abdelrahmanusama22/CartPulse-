import type { HttpClient, ListResponse } from '@/core/network';
import type { DiscountsRepository } from '../domain/DiscountsRepository';
import type { AdminDiscount, CreateDiscountPayload, DiscountStatus } from '../domain/entities';

export class DiscountsRepositoryImpl implements DiscountsRepository {
  constructor(private readonly http: HttpClient) {}

  async getDiscounts(): Promise<AdminDiscount[]> {
    const { data } = await this.http.get<ListResponse<AdminDiscount>>('/admin/discounts');
    return data.data;
  }

  async createDiscount(payload: CreateDiscountPayload): Promise<AdminDiscount> {
    const { data } = await this.http.post<AdminDiscount>('/admin/discounts', payload);
    return data;
  }

  async setStatus(id: string, status: DiscountStatus): Promise<AdminDiscount> {
    const { data } = await this.http.patch<AdminDiscount>(`/admin/discounts/${id}/status`, {
      status,
    });
    return data;
  }
}
