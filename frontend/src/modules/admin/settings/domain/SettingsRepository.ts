import type { AdminStoreSettings, UpdateStoreSettingsPayload } from './entities';

export interface SettingsRepository {
  getSettings(): Promise<AdminStoreSettings>;
  updateSettings(payload: UpdateStoreSettingsPayload): Promise<AdminStoreSettings>;
}
