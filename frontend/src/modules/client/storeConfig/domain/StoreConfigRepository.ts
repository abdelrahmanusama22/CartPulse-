import type { StorefrontConfig } from '@/core/domain';

export interface StoreConfigRepository {
  getStorefrontConfig(): Promise<StorefrontConfig>;
}
