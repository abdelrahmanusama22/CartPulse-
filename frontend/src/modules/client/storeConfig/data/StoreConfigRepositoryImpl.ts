import type { StorefrontConfig } from '@/core/domain';
import type { HttpClient } from '@/core/network';
import type { StoreConfigRepository } from '../domain/StoreConfigRepository';

export class StoreConfigRepositoryImpl implements StoreConfigRepository {
  constructor(private readonly http: HttpClient) {}

  async getStorefrontConfig(): Promise<StorefrontConfig> {
    const { data } = await this.http.get<StorefrontConfig>('/storefront/config');
    return data;
  }
}
