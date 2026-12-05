import { describe, expect, it } from 'vitest';
import { getApiBaseUrl } from './api';

describe('getApiBaseUrl', () => {
  it('uses a same-origin API proxy by default', () => {
    expect(getApiBaseUrl()).toBe('/api');
  });

  it('trims whitespace and a trailing slash from configured URLs', () => {
    expect(getApiBaseUrl('  https://api.example.test/  ')).toBe('https://api.example.test');
  });
});
