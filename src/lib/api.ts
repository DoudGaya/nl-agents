import { storage } from './storage';
import { environment } from '../config/environment';

const BASE_URL = environment.apiBaseUrl;

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';

interface ApiOptions {
  method?: HttpMethod;
  body?: Record<string, unknown>;
  headers?: Record<string, string>;
}

type RefreshResponse = {
  accessToken: string;
  refreshToken: string;
};

let refreshPromise: Promise<string> | null = null;

export class ApiError extends Error {
  constructor(public statusCode: number, message: string, public data?: unknown) {
    super(message);
    this.name = 'ApiError';
  }
}

function getErrorMessage(payload: unknown): string {
  if (!payload || typeof payload !== 'object') return 'Request failed';
  const candidate = (payload as { message?: unknown; error?: unknown }).message
    ?? (payload as { error?: unknown }).error;
  if (typeof candidate === 'string' && candidate.trim()) return candidate;
  if (candidate && typeof candidate === 'object') {
    const nested = (candidate as { message?: unknown }).message;
    if (typeof nested === 'string' && nested.trim()) return nested;
  }
  return 'Request failed';
}

async function refreshAccessToken(): Promise<string> {
  if (refreshPromise) return refreshPromise;
  refreshPromise = (async () => {
    const refreshToken = await storage.getRefreshToken();
    if (!refreshToken) throw new ApiError(401, 'Your session has expired. Please sign in again.');
    const response = await fetch(`${BASE_URL}/api/auth/refresh`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-app-source': 'nillar-agent-mobile',
      },
      body: JSON.stringify({ refreshToken }),
    });
    const payload = await response.json().catch(() => ({})) as Partial<RefreshResponse> & { error?: string };
    if (!response.ok || !payload.accessToken || !payload.refreshToken) {
      throw new ApiError(response.status, payload.error || 'Your session has expired. Please sign in again.');
    }
    await storage.setTokens(payload.accessToken, payload.refreshToken);
    return payload.accessToken;
  })().finally(() => { refreshPromise = null; });
  return refreshPromise;
}

async function performRequest(endpoint: string, options: ApiOptions, token: string | null) {
  const { method = 'GET', body, headers = {} } = options;
  const reqHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-app-source': 'nillar-agent-mobile',
    ...headers,
  };

  if (token) reqHeaders['Authorization'] = `Bearer ${token}`;

  return fetch(`${BASE_URL}${endpoint}`, {
    method,
    headers: reqHeaders,
    body: body ? JSON.stringify(body) : undefined,
  });

}

export async function apiRequest<T = unknown>(endpoint: string, options: ApiOptions = {}): Promise<T> {
  let response = await performRequest(endpoint, options, await storage.getToken());
  if (response.status === 401 && endpoint !== '/api/auth/refresh' && endpoint !== '/api/auth/login') {
    try {
      const accessToken = await refreshAccessToken();
      response = await performRequest(endpoint, options, accessToken);
    } catch {
      await storage.clear();
      throw new ApiError(401, 'Your session has expired. Please sign in again.');
    }
  }

  const json = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errorMsg = getErrorMessage(json);
    const isAuthError = response.status === 401 || 
      errorMsg === 'Invalid token' || 
      errorMsg === 'Authorization header required' ||
      errorMsg.toLowerCase().includes('token') ||
      errorMsg.toLowerCase().includes('authorization');

    if (isAuthError) {
      storage.clear().catch(() => {});
      import('../store/useAuthStore').then(({ useAuthStore }) => {
        useAuthStore.getState().logout().catch(() => {});
      }).catch(() => {});
    }
    throw new ApiError(response.status, errorMsg, json);
  }

  return json as T;
}

export async function revokeCurrentDeviceSession(): Promise<void> {
  const [accessToken, refreshToken] = await Promise.all([
    storage.getToken(),
    storage.getRefreshToken(),
  ]);
  if (!accessToken) return;
  await fetch(`${BASE_URL}/api/auth/logout`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${accessToken}`,
      'x-app-source': 'nillar-agent-mobile',
    },
    body: JSON.stringify({ refreshToken }),
  }).catch(() => {});
}

export const api = {
  get: <T = unknown>(url: string) => apiRequest<T>(url),
  post: <T = unknown>(url: string, body: Record<string, unknown>) => apiRequest<T>(url, { method: 'POST', body }),
  postIdempotent: <T = unknown>(url: string, body: Record<string, unknown>, idempotencyKey: string) =>
    apiRequest<T>(url, {
      method: 'POST',
      body,
      headers: { 'Idempotency-Key': idempotencyKey },
    }),
  put: <T = unknown>(url: string, body: Record<string, unknown>) => apiRequest<T>(url, { method: 'PUT', body }),
  patch: <T = unknown>(url: string, body: Record<string, unknown>) => apiRequest<T>(url, { method: 'PATCH', body }),
  delete: <T = unknown>(url: string) => apiRequest<T>(url, { method: 'DELETE' }),
};
