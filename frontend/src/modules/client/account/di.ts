import { apiClient } from '@/core/network';
import type { AccountRepository } from './domain/AccountRepository';
import type { SavedAddressRepository } from './domain/SavedAddressRepository';
import { AccountRepositoryImpl } from './data/AccountRepositoryImpl';
import { LocalSavedAddressRepository } from './data/LocalSavedAddressRepository';

export const accountRepository: AccountRepository = new AccountRepositoryImpl(apiClient);

export const savedAddressRepository: SavedAddressRepository = new LocalSavedAddressRepository(
  () => window.localStorage
);
