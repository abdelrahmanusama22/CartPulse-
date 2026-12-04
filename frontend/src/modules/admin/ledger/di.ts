import { apiClient } from '@/core/network';
import type { LedgerRepository } from './domain/LedgerRepository';
import { LedgerRepositoryImpl } from './data/LedgerRepositoryImpl';

export const ledgerRepository: LedgerRepository = new LedgerRepositoryImpl(apiClient);
