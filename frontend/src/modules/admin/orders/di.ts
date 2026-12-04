import { apiClient } from '@/core/network';
import type { AdminOrdersRepository } from './domain/AdminOrdersRepository';
import { AdminOrdersRepositoryImpl } from './data/AdminOrdersRepositoryImpl';

export const adminOrdersRepository: AdminOrdersRepository = new AdminOrdersRepositoryImpl(
  apiClient
);
