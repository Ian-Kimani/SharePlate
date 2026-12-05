export function getApiBaseUrl(configuredUrl?: string): string {
  const value = configuredUrl?.trim();
  return value ? value.replace(/\/$/, '') : '/api';
}

const API_BASE_URL = getApiBaseUrl(import.meta.env.VITE_API_BASE_URL);

interface ApiErrorPayload {
  message?: string | string[];
  details?: string[];
}

export async function apiRequest<T>(
  path: string,
  init?: RequestInit,
  accessToken?: string | null,
): Promise<T> {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const headers = new Headers(init?.headers);
  if (!headers.has('Accept')) headers.set('Accept', 'application/json');
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`);
  if (init?.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_BASE_URL}${normalizedPath}`, {
    ...init,
    headers,
  });

  if (!response.ok) {
    let payload: ApiErrorPayload = {};
    try {
      payload = (await response.json()) as ApiErrorPayload;
    } catch {
      // Keep a safe fallback for non-JSON proxy/network errors.
    }
    const message = Array.isArray(payload.message)
      ? payload.message.join(', ')
      : payload.message ?? payload.details?.join(', ');
    throw new Error(message || `API request failed with status ${response.status}`);
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}
