import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { afterEach, describe, expect, it } from 'vitest';
import { api, getErrorMessage, TOKEN_STORAGE_KEY, tokenStore } from '../src/services/client';

afterEach(() => tokenStore.clear());

describe('tokenStore', () => {
  it('persists, reads and clears the JWT', () => {
    expect(tokenStore.get()).toBeNull();
    tokenStore.set('jwt-token');
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe('jwt-token');
    expect(tokenStore.get()).toBe('jwt-token');
    tokenStore.clear();
    expect(tokenStore.get()).toBeNull();
  });
});

describe('api client', () => {
  it('attaches the bearer token to outgoing requests', async () => {
    tokenStore.set('jwt-token');
    let authorization: unknown;

    await api.get('/events', {
      adapter: async (config) => {
        authorization = config.headers.Authorization;
        return {
          data: { ok: true },
          status: 200,
          statusText: 'OK',
          headers: {},
          config: config as InternalAxiosRequestConfig,
        } as AxiosResponse;
      },
    });

    expect(authorization).toBe('Bearer jwt-token');
  });

  it('sends anonymous requests when no token is stored', async () => {
    let authorization: unknown = 'unset';

    await api.get('/events', {
      adapter: async (config) => {
        authorization = config.headers.Authorization;
        return {
          data: {},
          status: 200,
          statusText: 'OK',
          headers: {},
          config: config as InternalAxiosRequestConfig,
        } as AxiosResponse;
      },
    });

    expect(authorization).toBeUndefined();
  });
});

describe('getErrorMessage', () => {
  it('prefers the API error message and appends field details', () => {
    const apiError = Object.assign(new Error('Request failed'), {
      isAxiosError: true,
      response: {
        status: 400,
        data: { error: { message: 'Validation failed', details: [{ path: 'email', message: 'Invalid email' }] } },
      },
    });

    expect(getErrorMessage(apiError)).toBe('Validation failed: Invalid email');
  });

  it('falls back to the plain error message and a generic message', () => {
    expect(getErrorMessage(new Error('boom'))).toBe('boom');
    expect(getErrorMessage(undefined)).toBe('Something went wrong. Please try again.');
  });
});
