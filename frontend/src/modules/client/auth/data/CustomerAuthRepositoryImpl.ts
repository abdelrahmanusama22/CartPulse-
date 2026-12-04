import type { LoginPayload } from '@/core/domain';
import type { HttpClient } from '@/core/network';
import type { CustomerAuthRepository } from '../domain/CustomerAuthRepository';
import type { CustomerAuthResponse, RegisterPayload } from '../domain/entities';

export class CustomerAuthRepositoryImpl implements CustomerAuthRepository {
  constructor(private readonly http: HttpClient) {}

  async register(payload: RegisterPayload): Promise<CustomerAuthResponse> {
    const { data } = await this.http.post<CustomerAuthResponse>('/auth/register', payload);
    return data;
  }

  async login(payload: LoginPayload): Promise<CustomerAuthResponse> {
    const { data } = await this.http.post<CustomerAuthResponse>('/auth/login', payload);
    return data;
  }

  async logout(): Promise<void> {
    await this.http.post('/auth/logout');
  }

  async me(): Promise<CustomerAuthResponse> {
    const { data } = await this.http.get<CustomerAuthResponse>('/auth/me');
    return data;
  }
}
