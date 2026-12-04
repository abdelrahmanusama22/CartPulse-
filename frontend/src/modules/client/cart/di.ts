import { apiClient } from '@/core/network';
import type { CartRepository } from './domain/CartRepository';
import { CartRepositoryImpl } from './data/CartRepositoryImpl';

export const cartRepository: CartRepository = new CartRepositoryImpl(apiClient);
