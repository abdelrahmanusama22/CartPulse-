import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { UpdateStoreSettingsPayload } from '../../domain/entities';
import { settingsRepository } from '../../di';

export function useAdminStoreSettings() {
  return useQuery({
    queryKey: ['admin', 'settings'],
    queryFn: () => settingsRepository.getSettings(),
  });
}

export function useUpdateAdminStoreSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateStoreSettingsPayload) => settingsRepository.updateSettings(payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(['admin', 'settings'], updated);
      queryClient.invalidateQueries({ queryKey: ['storefront', 'config'] });
      queryClient.invalidateQueries({ queryKey: ['storefront', 'cart'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'analytics'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'inventory'] });
    },
  });
}
