import { apiFetch } from './api';
import { getAccessToken } from './auth-storage';

const BASE_URL =
  (process.env.EXPO_PUBLIC_BASE_URL ?? 'https://gogos-backend-review.onrender.com/api/').replace(/\/$/, '');

export type WaiterDetail = {
  servedBy: string;
  rateWaiter: number;
  _id: string;
};

export type Review = {
  _id: string;
  name: string;
  email: string;
  phone: string;
  submittedBy: string;
  overallExperience: number;
  averageRating: number;
  ratings: {
    foodQuality: number;
    service: number;
    ambiance: number;
    environment: number;
  };
  likedMost: string[];
  waiterDetails: WaiterDetail[];
  whatWentWrong: string[];
  whatWentWrongDetails: string;
  whatDidYouLove: string[];
  additionalComments: string;
  createdAt: string;
  updatedAt: string;
};

export type ReviewsResponse = {
  success: boolean;
  count: number;
  total: number;
  page: number;
  per_page: number;
  total_pages: number;
  has_next_page: boolean;
  has_prev_page: boolean;
  overallAverageRating: number;
  data: Review[];
};

export async function fetchReviews(page = 1, perPage = 10): Promise<ReviewsResponse> {
  const token = await getAccessToken();

  const response = await fetch(`${BASE_URL}/reviews?page=${page}&per_page=${perPage}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  const result: ReviewsResponse = await response.json();

  if (!response.ok || !result.success) {
    throw new Error('Failed to fetch reviews');
  }

  return result;
}

export async function deleteReview(id: string): Promise<void> {
  const token = await getAccessToken();

  const response = await fetch(`${BASE_URL}/reviews/${id}`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  if (!response.ok) {
    throw new Error('Failed to delete review');
  }
}
