import { getAccessToken } from './auth-storage';

const FALLBACK_BASE_URL = 'https://gogos-backend-review.onrender.com/api/';

function getBaseUrl() {
  const base =
    process.env.EXPO_PUBLIC_BASE_URL ??
    process.env.BASE_URL ??
    FALLBACK_BASE_URL;

  return base.endsWith('/') ? base : `${base}/`;
}

export async function apiFetch<T>(path: string): Promise<T> {
  const token = await getAccessToken();

  const response = await fetch(`${getBaseUrl()}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(result.message ?? 'Request failed');
  }

  return result.data as T;
}
