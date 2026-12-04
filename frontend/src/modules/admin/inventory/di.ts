import { apiClient } from '@/core/network';
import type { InventoryRepository } from './domain/InventoryRepository';
import { InventoryRepositoryImpl } from './data/InventoryRepositoryImpl';

export const inventoryRepository: InventoryRepository = new InventoryRepositoryImpl(apiClient);
