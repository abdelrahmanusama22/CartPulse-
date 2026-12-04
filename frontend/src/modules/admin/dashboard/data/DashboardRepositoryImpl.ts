import type { HttpClient } from '@/core/network';
import type { DashboardRepository } from '../domain/DashboardRepository';
import type { AnalyticsRange, OverviewReport } from '../domain/entities';

export class DashboardRepositoryImpl implements DashboardRepository {
  constructor(private readonly http: HttpClient) {}

  async getOverview(days: AnalyticsRange): Promise<OverviewReport> {
    const { data } = await this.http.get<OverviewReport>('/admin/analytics/overview', {
      params: { days },
    });
    return data;
  }
}
