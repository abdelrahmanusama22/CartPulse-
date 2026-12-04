import type { LoginPayload } from '@/core/domain';
import type { CustomerAuthResponse, RegisterPayload } from './entities';

/** Contract for the customer session. Presentation depends on this, never on HTTP. */
export interface CustomerAuthRepository {
  register(payload: RegisterPayload): Promise<CustomerAuthResponse>;
  login(payload: LoginPayload): Promise<CustomerAuthResponse>;
  logout(): Promise<void>;
  me(): Promise<CustomerAuthResponse>;
}
