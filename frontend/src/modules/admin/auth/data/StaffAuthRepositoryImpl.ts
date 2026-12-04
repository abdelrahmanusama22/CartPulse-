import type { LoginPayload } from '@/core/domain';
import type { HttpClient } from '@/core/network';
import type { StaffAuthRepository } from '../domain/StaffAuthRepository';
import type { StaffAuthResponse } from '../domain/entities';

export class StaffAuthRepositoryImpl implements StaffAuthRepository {
  constructor(private readonly http: HttpClient) {}

  async login(payload: LoginPayload): Promise<StaffAuthResponse> {
    const { data } = await this.http.post<StaffAuthResponse>('/admin/auth/login', payload);
    return data;
  }

  async logout(): Promise<void> {
    await this.http.post('/admin/auth/logout');
  }

  async me(): Promise<StaffAuthResponse> {
    const { data } = await this.http.get<StaffAuthResponse>('/admin/me');
    return data;
  }
}
