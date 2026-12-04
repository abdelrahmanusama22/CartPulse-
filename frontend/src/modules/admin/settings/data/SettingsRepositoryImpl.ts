import type { HttpClient } from '@/core/network';
import type { SettingsRepository } from '../domain/SettingsRepository';
import type { AdminStoreSettings, UpdateStoreSettingsPayload } from '../domain/entities';

export class SettingsRepositoryImpl implements SettingsRepository {
  constructor(private readonly http: HttpClient) {}

  async getSettings(): Promise<AdminStoreSettings> {
    const { data } = await this.http.get<AdminStoreSettings>('/admin/settings');
    return data;
  }

  async updateSettings(payload: UpdateStoreSettingsPayload): Promise<AdminStoreSettings> {
    const { data } = await this.http.patch<AdminStoreSettings>('/admin/settings', payload);
    return data;
  }
}
