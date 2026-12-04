import { apiClient } from '@/core/network';
import type { SettingsRepository } from './domain/SettingsRepository';
import { SettingsRepositoryImpl } from './data/SettingsRepositoryImpl';

export const settingsRepository: SettingsRepository = new SettingsRepositoryImpl(apiClient);
