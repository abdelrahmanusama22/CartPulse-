import type { Product } from '@/core/domain';
import type { ListResponse } from '@/core/network';

export interface CatalogRepository {
  getProducts(): Promise<ListResponse<Product>>;
  getProductBySlug(slug: string): Promise<Product>;
}
