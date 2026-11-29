import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './client';

export interface StorefrontConfig {
  store_name: string;
  contact_email: string;
  currency: string;
  standard_shipping_minor: number;
  free_shipping_threshold_minor: number;
  cod_enabled: boolean;
}

export interface AdminStoreSettings extends StorefrontConfig {
  timezone: string;
  low_stock_threshold: number;
  notifications_enabled: boolean;
  updated_at: string;
}

export interface UpdateStoreSettingsPayload {
  store_name: string;
  contact_email: string;
  currency: string;
  timezone: string;
  standard_shipping_minor: number;
  free_shipping_threshold_minor: number;
  low_stock_threshold: number;
  cod_enabled: boolean;
  notifications_enabled: boolean;
}

export const DEFAULT_STOREFRONT_CONFIG: StorefrontConfig = {
  store_name: 'Vayro',
  contact_email: 'hello@vayro.example',
  currency: 'EGP',
  standard_shipping_minor: 6500,
  free_shipping_threshold_minor: 200000,
  cod_enabled: true,
};

export function useStorefrontConfig() {
  return useQuery({
    queryKey: ['storefront', 'config'],
    queryFn: async () => {
      const { data } = await apiClient.get<StorefrontConfig>('/storefront/config');
      return data;
    },
    staleTime: 60_000,
    retry: 0,
  });
}

export function useAdminStoreSettings() {
  return useQuery({
    queryKey: ['admin', 'settings'],
    queryFn: async () => {
      const { data } = await apiClient.get<AdminStoreSettings>('/admin/settings');
      return data;
    },
  });
}

export function useUpdateAdminStoreSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: UpdateStoreSettingsPayload) => {
      const { data } = await apiClient.patch<AdminStoreSettings>('/admin/settings', payload);
      return data;
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(['admin', 'settings'], updated);
      queryClient.invalidateQueries({ queryKey: ['storefront', 'config'] });
      queryClient.invalidateQueries({ queryKey: ['storefront', 'cart'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'analytics'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'inventory'] });
    },
  });
}
