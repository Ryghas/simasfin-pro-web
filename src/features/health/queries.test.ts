import {afterEach, describe, expect, it, vi} from 'vitest';

import {getBackendHealth} from './queries';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('getBackendHealth', () => {
  it('mengembalikan unconfigured bila API_BASE_URL kosong', async () => {
    vi.stubEnv('API_BASE_URL', '');
    await expect(getBackendHealth()).resolves.toEqual({
      state: 'unconfigured',
      issues: ['API_BASE_URL belum diisi di .env.local'],
    });
  });

  it('mengembalikan up bila backend membalas 2xx', async () => {
    vi.stubEnv('API_BASE_URL', 'https://api.example.com');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('{"status":"ok"}')),
    );

    await expect(getBackendHealth()).resolves.toMatchObject({
      state: 'up',
      url: 'https://api.example.com/health',
    });
  });

  it('mengembalikan down beserta pesan bila backend gagal', async () => {
    vi.stubEnv('API_BASE_URL', 'https://api.example.com');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('', {status: 503})),
    );

    await expect(getBackendHealth()).resolves.toMatchObject({
      state: 'down',
      code: 'HTTP_ERROR',
      status: 503,
      message: 'Server membalas status 503',
    });
  });
});
