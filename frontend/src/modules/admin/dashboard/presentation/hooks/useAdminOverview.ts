import { useQuery } from '@tanstack/react-query';
import type { AnalyticsRange } from '../../domain/entities';
import { dashboardRepository } from '../../di';

export function useAdminOverview(days: AnalyticsRange, enabled = true) {
  return useQuery({
    queryKey: ['admin', 'analytics', 'overview', days],
    enabled,
    queryFn: () => dashboardRepository.getOverview(days),
  });
}
