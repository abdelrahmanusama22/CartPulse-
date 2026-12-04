import { apiClient } from '@/core/network';
import type { StoreConfigRepository } from './domain/StoreConfigRepository';
import { StoreConfigRepositoryImpl } from './data/StoreConfigRepositoryImpl';

export const storeConfigRepository: StoreConfigRepository = new StoreConfigRepositoryImpl(apiClient);
