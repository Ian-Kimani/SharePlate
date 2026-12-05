import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiRequest, getApiBaseUrl } from './api';

describe('getApiBaseUrl', () => {
  it('uses a same-origin API proxy by default', () => {
    expect(getApiBaseUrl()).toBe('/api');
  });

  it('trims whitespace and a trailing slash from configured URLs', () => {
    expect(getApiBaseUrl('  https://api.example.test/api/  ')).toBe('https://api.example.test/api');
  });
});

describe('apiRequest', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('sends a bearer token with JSON requests', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ id: 'user-1' }),
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(apiRequest('/v1/auth/me', undefined, 'demo-token')).resolves.toEqual({
      id: 'user-1',
    });

    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/v1/auth/me');
    expect(new Headers(options.headers).get('Authorization')).toBe('Bearer demo-token');
    expect(new Headers(options.headers).get('Accept')).toBe('application/json');
  });

  it('surfaces safe API error messages', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      status: 409,
      json: async () => ({ message: 'This listing is no longer available' }),
    }));

    await expect(apiRequest('/v1/reservations', { method: 'POST' })).rejects.toThrow(
      'This listing is no longer available',
    );
  });
});
