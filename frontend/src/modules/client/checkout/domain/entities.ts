import type { PaymentMethod } from '@/core/domain';

export interface PlaceOrderPayload {
  email: string;
  first_name: string;
  last_name: string;
  address_line1: string;
  address_line2?: string;
  city: string;
  postal_code?: string;
  country?: string;
  phone: string;
  payment_method: PaymentMethod;
  discount_code?: string;
}
