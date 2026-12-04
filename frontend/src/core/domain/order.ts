/** Order entities shared by checkout, the customer account and the admin dashboard. */

export type PaymentMethod = 'cod' | 'card';
export type PaymentStatus = 'pending' | 'paid' | 'refunded';
export type FulfillmentStatus =
  | 'unfulfilled'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  variant_id: string;
  product_name: string;
  sku: string;
  size: string | null;
  color: string | null;
  unit_price_minor: number;
  quantity: number;
  line_total_minor: number;
}

export interface OrderAddress {
  first_name: string;
  last_name: string;
  address_line1: string;
  address_line2: string | null;
  city: string;
  postal_code: string | null;
  country: string;
  phone: string;
}

export interface OrderEvent {
  id: string;
  event_type: string;
  note: string | null;
  actor_user_id: string | null;
  created_at: string;
}

export interface OrderSummary {
  id: string;
  order_number: string;
  user_id?: string;
  customer_email: string;
  customer_name: string;
  customer_phone: string;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  fulfillment_status: FulfillmentStatus;
  subtotal_minor: number;
  shipping_minor: number;
  discount_minor: number;
  total_minor: number;
  discount_code?: string;
  created_at: string;
  updated_at: string;
}

export interface OrderDetail extends OrderSummary {
  items: OrderItem[];
  address?: OrderAddress;
  events: OrderEvent[];
}
