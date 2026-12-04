import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CreateDiscountPayload, DiscountStatus } from '../../domain/entities';
import { discountsRepository } from '../../di';

export function useAdminDiscounts() {
  return useQuery({
    queryKey: ['admin', 'discounts'],
    queryFn: () => discountsRepository.getDiscounts(),
  });
}

export function useCreateAdminDiscount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateDiscountPayload) => discountsRepository.createDiscount(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'discounts'] });
    },
  });
}

export function useToggleDiscountStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: DiscountStatus }) =>
      discountsRepository.setStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'discounts'] });
    },
  });
}
