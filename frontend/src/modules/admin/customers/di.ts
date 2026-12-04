import { apiClient } from '@/core/network';
import type { CustomersRepository } from './domain/CustomersRepository';
import { CustomersRepositoryImpl } from './data/CustomersRepositoryImpl';

export const customersRepository: CustomersRepository = new CustomersRepositoryImpl(apiClient);
