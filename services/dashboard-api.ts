import { apiFetch } from './api';

export type DashboardData = {
  totalReviews: number;
  overallAverageRating: number;
  averageRatingBreakdown: {
    overallExperience: number;
    foodQuality: number;
    service: number;
    ambiance: number;
    environment: number;
  };
};

export async function fetchDashboardStats(): Promise<DashboardData> {
  return apiFetch<DashboardData>('dashboard');
}
