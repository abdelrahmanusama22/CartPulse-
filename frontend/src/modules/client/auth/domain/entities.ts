import type { AuthUser } from '@/core/domain';

export interface CustomerAuthResponse {
  user: AuthUser;
  csrf_token: string;
}

export interface RegisterPayload {
  full_name: string;
  email: string;
  password: string;
}
