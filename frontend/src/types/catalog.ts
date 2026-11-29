export interface Pagination {
  next_cursor: string | null;
  has_more: boolean;
}

export interface ListResponse<T> {
  data: T[];
  pagination: Pagination;
}

export interface ApiErrorDetail {
  code: string;
  message: string;
  fields?: Record<string, string>;
  request_id: string;
}

export interface ApiErrorResponse {
  error: ApiErrorDetail;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface Collection {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  sku: string;
  color: string;
  size: string;
  is_active: boolean;
  on_hand?: number;
  reserved?: number;
  available_stock: number;
}

export interface ProductImage {
  id: string;
  product_id: string;
  image_url: string;
  alt_text: string | null;
  sort_order: number;
  is_primary: boolean;
  created_at?: string;
}

export interface Product {
  id: string;
  category_id: string;
  category_name?: string;
  collection_id: string | null;
  name: string;
  slug: string;
  description: string | null;
  price_minor: number;
  status: string;
  created_at: string;
  updated_at: string;
  variants?: ProductVariant[];
  images?: ProductImage[];
}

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

export interface AdminPagePagination {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
  has_more: boolean;
}

export interface AdminProductListResponse {
  data: AdminProduct[];
  counts: AdminProductCounts;
  pagination: AdminPagePagination;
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

export type CategoryTab =
  | 'All pieces'
  | 'T-shirts'
  | 'Hoodies'
  | 'Trousers'
  | 'Shirts';

export type SortOption = 'featured' | 'price_asc' | 'price_desc' | 'newest';

export interface ColorOption {
  name: string;
  hex: string;
}

export interface ProductPresentation {
  badge: string;
  categoryLabel: Exclude<CategoryTab, 'All pieces'>;
  subtitle: string;
  fitLabel: string;
  fitNote: string;
  details: string[];
  colors: ColorOption[];
  sizes: string[];
  images: string[];
}
