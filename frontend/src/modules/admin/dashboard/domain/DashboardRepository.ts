import type { AnalyticsRange, OverviewReport } from './entities';

export interface DashboardRepository {
  getOverview(days: AnalyticsRange): Promise<OverviewReport>;
}
