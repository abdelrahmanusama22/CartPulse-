import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  AdminProductsParams,
  CreateAdminProductPayload,
  UpdateAdminProductPayload,
} from '../../domain/entities';
import { adminProductsRepository } from '../../di';

export function useAdminCategories() {
  return useQuery({
    queryKey: ['admin', 'categories'],
    queryFn: () => adminProductsRepository.getCategories(),
    staleTime: 5 * 60_000,
  });
}

export function useAdminCollections() {
  return useQuery({
    queryKey: ['admin', 'collections'],
    queryFn: () => adminProductsRepository.getCollections(),
    staleTime: 5 * 60_000,
  });
}

export function useAdminProducts(params: AdminProductsParams, enabled = true) {
  return useQuery({
    queryKey: ['admin', 'products', params],
    enabled,
    queryFn: () => adminProductsRepository.getProducts(params),
    placeholderData: (prev) => prev,
  });
}

export function useCreateAdminProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateAdminProductPayload) =>
      adminProductsRepository.createProduct(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
      queryClient.invalidateQueries({ queryKey: ['storefront', 'products'] });
    },
  });
}

export function useUpdateAdminProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateAdminProductPayload) =>
      adminProductsRepository.updateProduct(payload),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
      queryClient.invalidateQueries({ queryKey: ['storefront', 'products'] });
      queryClient.invalidateQueries({ queryKey: ['storefront', 'product', updated.slug] });
    },
  });
}

export function useArchiveAdminProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => adminProductsRepository.archiveProduct(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
      queryClient.invalidateQueries({ queryKey: ['storefront', 'products'] });
    },
  });
}
