import { useQuery } from '@tanstack/react-query';
import { apiClient } from './client';
import type { ListResponse, Product } from '../types/catalog';

export async function fetchStorefrontProducts(): Promise<ListResponse<Product>> {
  const { data } = await apiClient.get<ListResponse<Product>>('/storefront/products');
  return data;
}

export async function fetchProductBySlug(slug: string): Promise<Product> {
  const { data } = await apiClient.get<Product>(`/storefront/products/${encodeURIComponent(slug)}`);
  return data;
}

export function useStorefrontProducts() {
  return useQuery({
    queryKey: ['storefront', 'products'],
    queryFn: fetchStorefrontProducts,
    staleTime: 60_000,
    retry: 1,
  });
}

export function useProductBySlug(slug: string | undefined) {
  return useQuery({
    queryKey: ['storefront', 'product', slug],
    queryFn: () => fetchProductBySlug(slug!),
    enabled: Boolean(slug),
    staleTime: 60_000,
    retry: 1,
  });
}
