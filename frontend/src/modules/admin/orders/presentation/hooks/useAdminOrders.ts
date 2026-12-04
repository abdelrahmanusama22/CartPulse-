import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { AdminOrdersParams, UpdateOrderStatusPayload } from '../../domain/entities';
import { adminOrdersRepository } from '../../di';

export function useAdminOrders(params: AdminOrdersParams, enabled = true) {
  return useQuery({
    queryKey: ['admin', 'orders', params],
    queryFn: () => adminOrdersRepository.getOrders(params),
    enabled,
    placeholderData: (prev) => prev,
  });
}

export function useAdminOrderDetail(orderId: string | null) {
  return useQuery({
    queryKey: ['admin', 'order', orderId],
    queryFn: () => adminOrdersRepository.getOrder(orderId!),
    enabled: Boolean(orderId),
  });
}

export function useUpdateAdminOrderStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateOrderStatusPayload) => adminOrdersRepository.updateStatus(payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(['admin', 'order', updated.id], updated);
      queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
      queryClient.invalidateQueries({ queryKey: ['storefront', 'products'] });
    },
  });
}
