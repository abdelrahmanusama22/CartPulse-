import type { LoginPayload } from '@/core/domain';
import type { StaffAuthResponse } from './entities';

export interface StaffAuthRepository {
  login(payload: LoginPayload): Promise<StaffAuthResponse>;
  logout(): Promise<void>;
  me(): Promise<StaffAuthResponse>;
}
