import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { PlaceOrderPayload } from '../../domain/entities';
import { checkoutRepository } from '../../di';

export function usePlaceOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      payload,
      idempotencyKey,
    }: {
      payload: PlaceOrderPayload;
      idempotencyKey: string;
    }) => checkoutRepository.placeOrder(payload, idempotencyKey),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['storefront', 'cart'] });
      queryClient.invalidateQueries({ queryKey: ['storefront', 'products'] });
      queryClient.invalidateQueries({ queryKey: ['account', 'orders'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
    },
  });
}

export function useStorefrontOrder(orderNumber: string | undefined) {
  return useQuery({
    queryKey: ['storefront', 'order', orderNumber],
    queryFn: () => checkoutRepository.getOrder(orderNumber!),
    enabled: Boolean(orderNumber),
    retry: 1,
  });
}
