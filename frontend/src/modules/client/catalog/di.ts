import { apiClient } from '@/core/network';
import type { CatalogRepository } from './domain/CatalogRepository';
import { CatalogRepositoryImpl } from './data/CatalogRepositoryImpl';

export const catalogRepository: CatalogRepository = new CatalogRepositoryImpl(apiClient);
