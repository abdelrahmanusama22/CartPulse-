import { apiClient } from '@/core/network';
import type { CheckoutRepository } from './domain/CheckoutRepository';
import { CheckoutRepositoryImpl } from './data/CheckoutRepositoryImpl';

export const checkoutRepository: CheckoutRepository = new CheckoutRepositoryImpl(apiClient);
