import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';
import type {
  AdminProduct,
  AdminProductListResponse,
  Category,
  Collection,
  CreateAdminProductPayload,
  ListResponse,
  UpdateAdminProductPayload,
} from '../types/catalog';

export interface AdminProductsParams {
  status: 'all' | 'active' | 'draft' | 'archived';
  search: string;
  sort: 'newest' | 'price_asc' | 'price_desc';
  page: number;
  limit: number;
}

export function useAdminCategories() {
  return useQuery({
    queryKey: ['admin', 'categories'],
    queryFn: async () => {
      const { data } = await apiClient.get<ListResponse<Category>>('/admin/categories');
      return data.data;
    },
    staleTime: 5 * 60_000,
  });
}

export function useAdminCollections() {
  return useQuery({
    queryKey: ['admin', 'collections'],
    queryFn: async () => {
      const { data } = await apiClient.get<ListResponse<Collection>>('/admin/collections');
      return data.data;
    },
    staleTime: 5 * 60_000,
  });
}

export function useAdminProducts(params: AdminProductsParams, enabled = true) {
  return useQuery({
    queryKey: ['admin', 'products', params],
    enabled,
    queryFn: async () => {
      const { data } = await apiClient.get<AdminProductListResponse>('/admin/products', {
        params: {
          status: params.status,
          search: params.search || undefined,
          sort: params.sort,
          page: params.page,
          limit: params.limit,
        },
      });
      return data;
    },
    placeholderData: (prev) => prev,
  });
}

export function useCreateAdminProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateAdminProductPayload) => {
      const { data } = await apiClient.post<AdminProduct>('/admin/products', payload);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
      queryClient.invalidateQueries({ queryKey: ['storefront', 'products'] });
    },
  });
}

export function useUpdateAdminProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...body }: UpdateAdminProductPayload) => {
      const { data } = await apiClient.patch<AdminProduct>(`/admin/products/${id}`, body);
      return data;
    },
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
    mutationFn: async (id: string) => {
      const { data } = await apiClient.delete(`/admin/products/${id}`);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
      queryClient.invalidateQueries({ queryKey: ['storefront', 'products'] });
    },
  });
}

export function useAdjustVariantInventory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      variantId,
      delta,
      setOnHand,
      reason,
    }: {
      variantId: string;
      delta?: number;
      setOnHand?: number;
      reason?: string;
    }) => {
      const { data } = await apiClient.patch(`/admin/inventory/${variantId}`, {
        delta,
        set_on_hand: setOnHand,
        reason,
      });
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
      queryClient.invalidateQueries({ queryKey: ['storefront', 'products'] });
    },
  });
}
