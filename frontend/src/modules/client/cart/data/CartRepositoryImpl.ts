import type { HttpClient } from '@/core/network';
import type { CartRepository } from '../domain/CartRepository';
import type { DiscountValidationResponse, ServerCart } from '../domain/entities';

export class CartRepositoryImpl implements CartRepository {
  constructor(private readonly http: HttpClient) {}

  async getCart(): Promise<ServerCart> {
    const { data } = await this.http.get<ServerCart>('/storefront/cart');
    return data;
  }

  async addItem(variantId: string, quantity: number): Promise<ServerCart> {
    const { data } = await this.http.post<ServerCart>('/storefront/cart/items', {
      variant_id: variantId,
      quantity,
    });
    return data;
  }

  async updateItem(itemId: string, quantity: number): Promise<ServerCart> {
    const { data } = await this.http.patch<ServerCart>(`/storefront/cart/items/${itemId}`, {
      quantity,
    });
    return data;
  }

  async removeItem(itemId: string): Promise<ServerCart> {
    const { data } = await this.http.delete<ServerCart>(`/storefront/cart/items/${itemId}`);
    return data;
  }

  async validateDiscount(code: string, subtotalMinor: number): Promise<DiscountValidationResponse> {
    const { data } = await this.http.post<DiscountValidationResponse>(
      '/storefront/discounts/validate',
      {
        code,
        subtotal_minor: subtotalMinor,
      }
    );
    return data;
  }
}
