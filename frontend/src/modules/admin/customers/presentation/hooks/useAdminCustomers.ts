import { useQuery } from '@tanstack/react-query';
import { customersRepository } from '../../di';

export function useAdminCustomers(search: string, enabled = true) {
  return useQuery({
    queryKey: ['admin', 'customers', search],
    enabled,
    queryFn: () => customersRepository.getCustomers(search),
    placeholderData: (prev) => prev,
  });
}
