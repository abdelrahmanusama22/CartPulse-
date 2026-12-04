import type { AdminCustomerListResponse } from './entities';

export interface CustomersRepository {
  getCustomers(search: string): Promise<AdminCustomerListResponse>;
}
