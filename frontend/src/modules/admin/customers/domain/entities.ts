export interface AdminCustomer {
  id: string;
  full_name: string;
  email: string;
  city: string;
  country: string;
  orders_count: number;
  total_spent_minor: number;
  created_at: string;
}

export interface AdminCustomerListResponse {
  data: AdminCustomer[];
  total: number;
}
