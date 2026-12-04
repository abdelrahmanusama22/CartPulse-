import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { AdjustInventoryPayload } from '../../domain/entities';
import { inventoryRepository } from '../../di';

export function useAdminInventory() {
  return useQuery({
    queryKey: ['admin', 'inventory'],
    queryFn: () => inventoryRepository.getInventory(),
  });
}

export function useAdjustVariantInventory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: AdjustInventoryPayload) => inventoryRepository.adjustVariant(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
      queryClient.invalidateQueries({ queryKey: ['storefront', 'products'] });
    },
  });
}
