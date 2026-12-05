export function getApiBaseUrl(configuredUrl?: string): string {
  const value = configuredUrl?.trim();
  return value ? value.replace(/\/$/, '') : '/api';
}

const API_BASE_URL = getApiBaseUrl(import.meta.env.VITE_API_BASE_URL);

export async function apiRequest<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const response = await fetch(`${API_BASE_URL}${normalizedPath}`, {
    ...init,
    headers: {
      Accept: 'application/json',
      ...init?.headers,
    },
  });

  if (!response.ok) {
    throw new Error(`API request failed with status ${response.status}`);
  }

  return (await response.json()) as T;
}
