import { apiClient } from '@/core/network';
import type { CustomerAuthRepository } from './domain/CustomerAuthRepository';
import { CustomerAuthRepositoryImpl } from './data/CustomerAuthRepositoryImpl';

export const customerAuthRepository: CustomerAuthRepository = new CustomerAuthRepositoryImpl(
  apiClient
);
