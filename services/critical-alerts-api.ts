import { getAccessToken } from './auth-storage';

const FALLBACK_BASE_URL = 'https://gogos-backend-review.onrender.com/api/';
const ALERTS_PATH = process.env.EXPO_PUBLIC_CRITICAL_ALERTS_PATH ?? 'alerts';

export type CriticalAlertReview = {
  _id?: string;
  name?: string;
  email?: string;
  phone?: string;
  averageRating?: number;
  overallExperience?: number;
  additionalComments?: string;
  whatWentWrong?: string[];
  whatWentWrongDetails?: string;
  likedMost?: string[];
  ratings?: {
    foodQuality?: number;
    service?: number;
    ambiance?: number;
    environment?: number;
  };
  createdAt?: string;
};

export type CriticalAlert = {
  _id: string;
  status?: string;
  message?: string;
  type?: string;
  createdAt?: string;
  reviewId?: CriticalAlertReview | string | null;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  averageRating?: number;
  responseMessage?: string | null;
  respondedBy?: string | null;
  respondedAt?: string | null;
  [key: string]: any;
};

function getBaseUrl() {
  const base =
    process.env.EXPO_PUBLIC_BASE_URL ??
    process.env.BASE_URL ??
    FALLBACK_BASE_URL;

  return base.endsWith('/') ? base : `${base}/`;
}

async function parseJsonSafe(response: Response) {
  const text = await response.text();
  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export async function fetchActiveCriticalAlert(): Promise<CriticalAlert | null> {
  const token = await getAccessToken();

  const response = await fetch(`${getBaseUrl()}${ALERTS_PATH}/pending`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  if (response.status === 204 || response.status === 404) {
    return null;
  }

  const result = await parseJsonSafe(response);

  if (!response.ok) {
    throw new Error(result?.message ?? 'Failed to fetch pending critical alerts');
  }

  if (result && typeof result.success === 'boolean' && !result.success) {
    throw new Error(result.message ?? 'Failed to fetch pending critical alerts');
  }

  const alerts = Array.isArray(result?.data) ? result.data : [];
  return (alerts[0] ?? null) as CriticalAlert | null;
}

export async function respondToCriticalAlert(alertId: string, responseMessage = 'Got it'): Promise<void> {
  const token = await getAccessToken();

  const response = await fetch(`${getBaseUrl()}${ALERTS_PATH}/${alertId}/respond`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ responseMessage }),
  });

  const result = await parseJsonSafe(response);

  if (!response.ok || (result && typeof result.success === 'boolean' && !result.success)) {
    throw new Error(result?.message ?? 'Failed to respond to critical alert');
  }
}
