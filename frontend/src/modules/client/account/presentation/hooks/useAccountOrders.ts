import { useQuery } from '@tanstack/react-query';
import { accountRepository } from '../../di';

export function useAccountOrders(enabled: boolean) {
  return useQuery({
    queryKey: ['account', 'orders'],
    queryFn: () => accountRepository.getOrders(),
    enabled,
  });
}
