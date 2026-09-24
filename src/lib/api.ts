import { storage } from './storage';
import { environment } from '../config/environment';

const BASE_URL = environment.apiBaseUrl;

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';

interface ApiOptions {
  method?: HttpMethod;
  body?: Record<string, unknown>;
  headers?: Record<string, string>;
}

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

export async function apiRequest<T = unknown>(endpoint: string, options: ApiOptions = {}): Promise<T> {
  const { method = 'GET', body, headers = {} } = options;
  const token = await storage.getToken();

  const reqHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-app-source': 'nillar-agent',
    ...headers,
  };

  if (token) reqHeaders['Authorization'] = `Bearer ${token}`;

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    method,
    headers: reqHeaders,
    body: body ? JSON.stringify(body) : undefined,
  });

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
