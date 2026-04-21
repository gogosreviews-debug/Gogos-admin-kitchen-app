import { getAccessToken } from './auth-storage';

const BASE_URL =
  (process.env.EXPO_PUBLIC_BASE_URL ?? 'https://gogos-backend-review.onrender.com/api/').replace(/\/$/, '');

export type Waiter = {
  _id: string;
  fullName: string;
  phone: string;
  isActive: boolean;
  leftOn: string | null;
  totalRatingScore: number;
  totalRatingCount: number;
  averageWaiterRating: number;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
};

export type WaitersResponse = {
  success: boolean;
  count: number;
  total: number;
  page: number;
  per_page: number;
  total_pages: number;
  has_next_page: boolean;
  has_prev_page: boolean;
  data: Waiter[];
};

export async function fetchWaiters(page = 1, perPage = 10): Promise<WaitersResponse> {
  const token = await getAccessToken();

  const response = await fetch(`${BASE_URL}/waiters?page=${page}&per_page=${perPage}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  const result: WaitersResponse = await response.json();

  if (!response.ok || !result.success) {
    throw new Error('Failed to fetch waiters');
  }

  return result;
}

export type WaiterPayload = {
  fullName: string;
  phone: string;
};

export async function createWaiter(payload: WaiterPayload): Promise<void> {
  const token = await getAccessToken();

  const response = await fetch(`${BASE_URL}/waiters`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(payload),
  });

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(result.message ?? 'Failed to create waiter');
  }
}

export async function updateWaiter(id: string, payload: WaiterPayload): Promise<void> {
  const token = await getAccessToken();

  const response = await fetch(`${BASE_URL}/waiters/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(payload),
  });

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(result.message ?? 'Failed to update waiter');
  }
}

export async function deleteWaiter(id: string): Promise<void> {
  const token = await getAccessToken();

  const response = await fetch(`${BASE_URL}/waiters/${id}`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  if (!response.ok) {
    throw new Error('Failed to delete waiter');
  }
}
