import { apiClient } from '@/core/network';
import type { AdminProductsRepository } from './domain/AdminProductsRepository';
import { AdminProductsRepositoryImpl } from './data/AdminProductsRepositoryImpl';

export const adminProductsRepository: AdminProductsRepository = new AdminProductsRepositoryImpl(
  apiClient
);
