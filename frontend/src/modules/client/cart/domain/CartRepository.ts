import type { DiscountValidationResponse, ServerCart } from './entities';

export interface CartRepository {
  getCart(): Promise<ServerCart>;
  addItem(variantId: string, quantity: number): Promise<ServerCart>;
  updateItem(itemId: string, quantity: number): Promise<ServerCart>;
  removeItem(itemId: string): Promise<ServerCart>;
  validateDiscount(code: string, subtotalMinor: number): Promise<DiscountValidationResponse>;
}
