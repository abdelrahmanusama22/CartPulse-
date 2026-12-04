import type { AuthUser } from '@/core/domain';

export interface StaffAuthResponse {
  user: AuthUser;
  role: string;
  permissions: string[];
  csrf_token: string;
}

export interface StaffSessionUser {
  user: AuthUser;
  role: string;
  permissions: string[];
}
