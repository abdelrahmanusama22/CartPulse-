import { useQuery } from '@tanstack/react-query';
import { storeConfigRepository } from '../../di';

export function useStorefrontConfig() {
  return useQuery({
    queryKey: ['storefront', 'config'],
    queryFn: () => storeConfigRepository.getStorefrontConfig(),
    staleTime: 60_000,
    retry: 0,
  });
}
