import type { HttpClient, ListResponse } from '@/core/network';
import type { InventoryRepository } from '../domain/InventoryRepository';
import type { AdjustInventoryPayload, AdminInventoryItem } from '../domain/entities';

export class InventoryRepositoryImpl implements InventoryRepository {
  constructor(private readonly http: HttpClient) {}

  async getInventory(): Promise<AdminInventoryItem[]> {
    const { data } = await this.http.get<ListResponse<AdminInventoryItem>>('/admin/inventory');
    return data.data;
  }

  async adjustVariant({
    variantId,
    delta,
    setOnHand,
    reason,
  }: AdjustInventoryPayload): Promise<unknown> {
    const { data } = await this.http.patch(`/admin/inventory/${variantId}`, {
      delta,
      set_on_hand: setOnHand,
      reason,
    });
    return data;
  }
}
