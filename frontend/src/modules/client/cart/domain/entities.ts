export interface ServerCartItem {
  id: string;
  variant_id: string;
  product_id: string;
  product_name: string;
  product_slug: string;
  sku: string;
  color: string;
  size: string;
  price_minor: number;
  quantity: number;
  line_total_minor: number;
  available_stock: number;
  primary_image_url: string;
}

export interface ServerCart {
  id: string;
  items: ServerCartItem[];
  item_count: number;
  subtotal_minor: number;
  shipping_minor: number;
  free_shipping_threshold_minor: number;
  total_minor: number;
}

export interface DiscountValidationResponse {
  code: string;
  discount_type: 'percentage' | 'fixed';
  value: number;
  discount_minor: number;
  label: string;
  min_order_minor: number;
}
