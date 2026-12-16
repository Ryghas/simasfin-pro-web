import {describe, expect, it, vi} from 'vitest';
import {z} from 'zod';

import {createApiClient} from './client';
import {ApiError, isRetryableError} from './errors';

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {'Content-Type': 'application/json'},
  });

describe('createApiClient', () => {
  it('menyusun URL, query, header X-Request-ID, dan Bearer token', async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValue(jsonResponse({ok: true}));
    const client = createApiClient({
      baseURL: 'https://api.example.com',
      getToken: () => 'token-123',
      fetchImpl,
    });

    await client.request({
      path: '/v1/branches',
      query: {province_id: 7, q: undefined},
    });

    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe('https://api.example.com/v1/branches?province_id=7');
    const headers = init?.headers as Record<string, string>;
    expect(headers.Authorization).toBe('Bearer token-123');
    expect(headers['X-Request-ID']).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('requestZod mengembalikan data yang lolos schema', async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValue(jsonResponse({id: 1, name: 'Jakarta'}));
    const client = createApiClient({
      baseURL: 'https://api.example.com',
      fetchImpl,
    });

    const result = await client.requestZod(
      z.object({id: z.number(), name: z.string()}),
      {
        path: '/v1/branches/1',
      },
    );

    expect(result).toEqual({id: 1, name: 'Jakarta'});
  });

  it('requestZod melempar INVALID_RESPONSE bila kontrak dilanggar', async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValue(jsonResponse({id: 'satu'}));
    const client = createApiClient({
      baseURL: 'https://api.example.com',
      fetchImpl,
    });

    await expect(
      client.requestZod(z.object({id: z.number()}), {path: '/v1/branches/1'}),
    ).rejects.toMatchObject({code: 'INVALID_RESPONSE'});
  });

  it('memakai pesan dari body untuk status non-2xx', async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValue(jsonResponse({message: 'Token kedaluwarsa'}, 401));
    const client = createApiClient({
      baseURL: 'https://api.example.com',
      fetchImpl,
    });

    const error = await client
      .request({path: '/v1/me'})
      .catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      code: 'HTTP_ERROR',
      status: 401,
      message: 'Token kedaluwarsa',
    });
    expect(isRetryableError(error)).toBe(false);
  });

  it('memetakan kegagalan jaringan ke NETWORK_ERROR yang bisa dicoba ulang', async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockRejectedValue(new TypeError('fetch failed'));
    const client = createApiClient({
      baseURL: 'https://api.example.com',
      fetchImpl,
    });

    const error = await client
      .request({path: '/health'})
      .catch((e: unknown) => e);

    expect(error).toMatchObject({code: 'NETWORK_ERROR'});
    expect(isRetryableError(error)).toBe(true);
  });

  it('memetakan timeout ke TIMEOUT', async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockRejectedValue(new DOMException('signal timed out', 'TimeoutError'));
    const client = createApiClient({
      baseURL: 'https://api.example.com',
      timeoutMs: 2000,
      fetchImpl,
    });

    await expect(client.request({path: '/health'})).rejects.toMatchObject({
      code: 'TIMEOUT',
      message: 'Server tidak merespons dalam 2 detik',
    });
  });
});
