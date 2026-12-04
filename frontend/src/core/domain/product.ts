/** Catalog entities shared by the storefront and the admin dashboard. */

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
