/** Identity entities shared by the customer and staff sessions. */

export interface AuthUser {
  id: string;
  email: string;
  full_name: string;
  status: string;
  created_at: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}
