import type { AdjustInventoryPayload, AdminInventoryItem } from './entities';

export interface InventoryRepository {
  getInventory(): Promise<AdminInventoryItem[]>;
  adjustVariant(payload: AdjustInventoryPayload): Promise<unknown>;
}
