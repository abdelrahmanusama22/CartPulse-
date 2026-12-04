import { apiClient } from '@/core/network';
import type { DashboardRepository } from './domain/DashboardRepository';
import { DashboardRepositoryImpl } from './data/DashboardRepositoryImpl';

export const dashboardRepository: DashboardRepository = new DashboardRepositoryImpl(apiClient);
