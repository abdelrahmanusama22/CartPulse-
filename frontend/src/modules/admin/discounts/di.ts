import { apiClient } from '@/core/network';
import type { DiscountsRepository } from './domain/DiscountsRepository';
import { DiscountsRepositoryImpl } from './data/DiscountsRepositoryImpl';

export const discountsRepository: DiscountsRepository = new DiscountsRepositoryImpl(apiClient);
