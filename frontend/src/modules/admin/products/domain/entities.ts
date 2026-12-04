import type { ProductImage, ProductVariant } from '@/core/domain';
import type { PagePagination } from '@/core/network';

export type AdminProductStatus = 'active' | 'draft' | 'archived';

export interface AdminProduct {
  id: string;
  category_id: string;
  category_name: string;
  collection_id: string | null;
  collection_name?: string;
  name: string;
  slug: string;
  description: string | null;
  price_minor: number;
  status: AdminProductStatus;
  primary_sku: string;
  variants_count: number;
  available_stock: number;
  primary_image_url: string;
  variants: ProductVariant[];
  images: ProductImage[];
  created_at: string;
  updated_at: string;
}

export interface AdminProductCounts {
  total: number;
  active: number;
  draft: number;
  archived: number;
}

export interface AdminProductListResponse {
  data: AdminProduct[];
  counts: AdminProductCounts;
  pagination: PagePagination;
}

export interface AdminProductsParams {
  status: 'all' | AdminProductStatus;
  search: string;
  sort: 'newest' | 'price_asc' | 'price_desc';
  page: number;
  limit: number;
}

export interface CreateAdminProductPayload {
  name: string;
  description: string;
  category_id: string;
  collection_id?: string | null;
  price_minor: number;
  status: AdminProductStatus;
  sku: string;
  color: string;
  sizes: string[];
  available_stock: number;
  image_url?: string;
  alt_text?: string;
}

export interface UpdateAdminProductPayload {
  id: string;
  name: string;
  description: string;
  category_id: string;
  collection_id?: string | null;
  price_minor: number;
  status: AdminProductStatus;
  sku: string;
  color: string;
  sizes: string[];
  available_stock?: number;
  image_url?: string;
  alt_text?: string;
}
