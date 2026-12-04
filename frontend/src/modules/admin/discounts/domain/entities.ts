export type DiscountType = 'percentage' | 'fixed';
export type DiscountStatus = 'active' | 'paused';

export interface AdminDiscount {
  id: string;
  code: string;
  discount_type: DiscountType;
  value: number;
  min_order_minor: number;
  max_uses: number | null;
  used_count: number;
  status: DiscountStatus;
  label: string;
  created_at: string;
  updated_at: string;
}

export interface CreateDiscountPayload {
  code: string;
  discount_type: DiscountType;
  value: number;
  min_order_minor: number;
  max_uses: number | null;
  status: DiscountStatus;
}
