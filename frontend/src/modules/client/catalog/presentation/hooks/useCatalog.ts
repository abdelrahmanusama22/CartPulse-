import { useQuery } from '@tanstack/react-query';
import { catalogRepository } from '../../di';

export function useStorefrontProducts() {
  return useQuery({
    queryKey: ['storefront', 'products'],
    queryFn: () => catalogRepository.getProducts(),
    staleTime: 60_000,
    retry: 1,
  });
}

export function useProductBySlug(slug: string | undefined) {
  return useQuery({
    queryKey: ['storefront', 'product', slug],
    queryFn: () => catalogRepository.getProductBySlug(slug!),
    enabled: Boolean(slug),
    staleTime: 60_000,
    retry: 1,
  });
}
