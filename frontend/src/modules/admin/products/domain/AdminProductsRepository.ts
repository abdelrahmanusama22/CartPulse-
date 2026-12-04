import type { Category, Collection } from '@/core/domain';
import type {
  AdminProduct,
  AdminProductListResponse,
  AdminProductsParams,
  CreateAdminProductPayload,
  UpdateAdminProductPayload,
} from './entities';

export interface AdminProductsRepository {
  getCategories(): Promise<Category[]>;
  getCollections(): Promise<Collection[]>;
  getProducts(params: AdminProductsParams): Promise<AdminProductListResponse>;
  createProduct(payload: CreateAdminProductPayload): Promise<AdminProduct>;
  updateProduct(payload: UpdateAdminProductPayload): Promise<AdminProduct>;
  archiveProduct(id: string): Promise<unknown>;
}
