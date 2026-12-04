import type { Category, Collection } from '@/core/domain';
import type { HttpClient, ListResponse } from '@/core/network';
import type { AdminProductsRepository } from '../domain/AdminProductsRepository';
import type {
  AdminProduct,
  AdminProductListResponse,
  AdminProductsParams,
  CreateAdminProductPayload,
  UpdateAdminProductPayload,
} from '../domain/entities';

export class AdminProductsRepositoryImpl implements AdminProductsRepository {
  constructor(private readonly http: HttpClient) {}

  async getCategories(): Promise<Category[]> {
    const { data } = await this.http.get<ListResponse<Category>>('/admin/categories');
    return data.data;
  }

  async getCollections(): Promise<Collection[]> {
    const { data } = await this.http.get<ListResponse<Collection>>('/admin/collections');
    return data.data;
  }

  async getProducts(params: AdminProductsParams): Promise<AdminProductListResponse> {
    const { data } = await this.http.get<AdminProductListResponse>('/admin/products', {
      params: {
        status: params.status,
        search: params.search || undefined,
        sort: params.sort,
        page: params.page,
        limit: params.limit,
      },
    });
    return data;
  }

  async createProduct(payload: CreateAdminProductPayload): Promise<AdminProduct> {
    const { data } = await this.http.post<AdminProduct>('/admin/products', payload);
    return data;
  }

  async updateProduct({ id, ...body }: UpdateAdminProductPayload): Promise<AdminProduct> {
    const { data } = await this.http.patch<AdminProduct>(`/admin/products/${id}`, body);
    return data;
  }

  async archiveProduct(id: string): Promise<unknown> {
    const { data } = await this.http.delete(`/admin/products/${id}`);
    return data;
  }
}
