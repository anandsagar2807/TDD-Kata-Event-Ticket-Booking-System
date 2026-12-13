import axios, { AxiosError } from 'axios';
import type { ApiFieldError } from './types';

export const TOKEN_STORAGE_KEY = 'ticketflow.token';

export const tokenStore = {
  get(): string | null {
    try {
      return localStorage.getItem(TOKEN_STORAGE_KEY);
    } catch {
      return null;
    }
  },
  set(token: string) {
    try {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } catch {
      /* storage unavailable (private mode) - token stays in memory only */
    }
  },
  clear() {
    try {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    } catch {
      /* ignore */
    }
  },
};

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? '/api',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const isAuthCall = error.config?.url?.includes('/auth/login') || error.config?.url?.includes('/auth/register');
    if (error.response?.status === 401 && tokenStore.get() && !isAuthCall) {
      tokenStore.clear();
      window.dispatchEvent(new Event('ticketflow:unauthorized'));
    }
    return Promise.reject(error);
  },
);

interface ApiErrorBody {
  error?: { message?: string; details?: ApiFieldError[] };
}

/** True when the API rejected the request because of a missing/expired session. */
export const isUnauthorized = (error: unknown): boolean =>
  axios.isAxiosError(error) && error.response?.status === 401;

/** Human friendly message (plus optional field errors) extracted from an API failure. */
export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const body = error.response?.data as ApiErrorBody | undefined;
    if (body?.error?.message) {
      if (body.error.details?.length) {
        return `${body.error.message}: ${body.error.details.map((d) => d.message).join(', ')}`;
      }
      return body.error.message;
    }
    if (!error.response) return 'Cannot reach the server. Is the API running?';
  }
  if (error instanceof Error) return error.message;
  return 'Something went wrong. Please try again.';
}
