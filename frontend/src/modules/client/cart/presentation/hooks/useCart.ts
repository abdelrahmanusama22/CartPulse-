import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { cartRepository } from '../../di';

export function useServerCart(enabled = true) {
  return useQuery({
    queryKey: ['storefront', 'cart'],
    queryFn: () => cartRepository.getCart(),
    enabled,
    staleTime: 0,
    refetchOnMount: 'always',
    retry: 0,
  });
}

export function useAddCartItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ variantId, quantity }: { variantId: string; quantity: number }) =>
      cartRepository.addItem(variantId, quantity),
    onSuccess: (cart) => {
      queryClient.setQueryData(['storefront', 'cart'], cart);
    },
  });
}

export function useUpdateCartItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ itemId, quantity }: { itemId: string; quantity: number }) =>
      cartRepository.updateItem(itemId, quantity),
    onSuccess: (cart) => {
      queryClient.setQueryData(['storefront', 'cart'], cart);
    },
  });
}

export function useRemoveCartItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (itemId: string) => cartRepository.removeItem(itemId),
    onSuccess: (cart) => {
      queryClient.setQueryData(['storefront', 'cart'], cart);
    },
  });
}

export function useValidateStorefrontDiscount() {
  return useMutation({
    mutationFn: ({ code, subtotalMinor }: { code: string; subtotalMinor: number }) =>
      cartRepository.validateDiscount(code, subtotalMinor),
  });
}
