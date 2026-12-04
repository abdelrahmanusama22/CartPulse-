import type { Product } from '@/core/domain';
import type { HttpClient, ListResponse } from '@/core/network';
import type { CatalogRepository } from '../domain/CatalogRepository';

export class CatalogRepositoryImpl implements CatalogRepository {
  constructor(private readonly http: HttpClient) {}

  async getProducts(): Promise<ListResponse<Product>> {
    const { data } = await this.http.get<ListResponse<Product>>('/storefront/products');
    return data;
  }

  async getProductBySlug(slug: string): Promise<Product> {
    const { data } = await this.http.get<Product>(
      `/storefront/products/${encodeURIComponent(slug)}`
    );
    return data;
  }
}
