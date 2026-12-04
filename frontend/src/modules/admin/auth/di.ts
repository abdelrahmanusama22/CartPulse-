import { apiClient } from '@/core/network';
import type { StaffAuthRepository } from './domain/StaffAuthRepository';
import { StaffAuthRepositoryImpl } from './data/StaffAuthRepositoryImpl';

export const staffAuthRepository: StaffAuthRepository = new StaffAuthRepositoryImpl(apiClient);
