export interface AdminInventoryItem {
  variant_id: string;
  product_id: string;
  product_name: string;
  product_slug: string;
  sku: string;
  color: string;
  size: string;
  is_active: boolean;
  on_hand: number;
  reserved: number;
  available_stock: number;
  low_stock_threshold: number;
  updated_at: string;
}

export interface AdjustInventoryPayload {
  variantId: string;
  delta?: number;
  setOnHand?: number;
  reason?: string;
}
