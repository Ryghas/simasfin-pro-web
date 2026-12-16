import type {z} from 'zod';

import {ApiError} from './errors';

/**
 * API client berbasis `fetch` (bukan axios) supaya ikut memoization & caching Next.js.
 * Polanya sama dengan `createApiClient` di simasfin-app: setiap respons divalidasi Zod
 * (`requestZod`), setiap request membawa `X-Request-ID` untuk tracing.
 */
export interface ApiClientOptions {
  baseURL: string;
  timeoutMs?: number;
  /** Token Bearer, mis. dibaca dari cookie sesi di Server Component/Action. */
  getToken?: () =>
    string | null | undefined | Promise<string | null | undefined>;
  fetchImpl?: typeof fetch;
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path: string;
  query?: Record<string, string | number | boolean | null | undefined>;
  body?: unknown;
  headers?: Record<string, string>;
  /** Diteruskan ke `fetch`, mis. `{next: {tags: ['branches']}}`. */
  init?: Omit<RequestInit, 'method' | 'body' | 'headers' | 'signal'>;
}

export interface ApiClient {
  request: (options: RequestOptions) => Promise<unknown>;
  requestZod: <TSchema extends z.ZodType>(
    schema: TSchema,
    options: RequestOptions,
  ) => Promise<z.infer<TSchema>>;
}

function buildUrl(
  baseURL: string,
  path: string,
  query: RequestOptions['query'],
): string {
  const url = new URL(`${baseURL}${path.startsWith('/') ? path : `/${path}`}`);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== null && value !== undefined) {
      url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}

async function readBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) {
    return null;
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

function messageFromBody(body: unknown, fallback: string): string {
  if (
    body &&
    typeof body === 'object' &&
    'message' in body &&
    typeof body.message === 'string'
  ) {
    return body.message;
  }
  return fallback;
}

export function createApiClient(options: ApiClientOptions): ApiClient {
  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? 15000;

  const request = async ({
    method = 'GET',
    path,
    query,
    body,
    headers,
    init,
  }: RequestOptions) => {
    const requestId = crypto.randomUUID();
    const token = await options.getToken?.();

    let response: Response;
    try {
      response = await fetchImpl(buildUrl(options.baseURL, path, query), {
        ...init,
        method,
        headers: {
          Accept: 'application/json',
          'X-Request-ID': requestId,
          ...(body === undefined ? {} : {'Content-Type': 'application/json'}),
          ...(token ? {Authorization: `Bearer ${token}`} : {}),
          ...headers,
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (cause) {
      const isTimeout =
        cause instanceof DOMException && cause.name === 'TimeoutError';
      throw new ApiError({
        message: isTimeout
          ? `Server tidak merespons dalam ${timeoutMs / 1000} detik`
          : 'Tidak dapat terhubung ke server',
        code: isTimeout ? 'TIMEOUT' : 'NETWORK_ERROR',
        requestId,
        cause,
      });
    }

    const data = await readBody(response);
    if (!response.ok) {
      throw new ApiError({
        message: messageFromBody(
          data,
          `Server membalas status ${response.status}`,
        ),
        code: 'HTTP_ERROR',
        status: response.status,
        requestId,
        data,
      });
    }
    return data;
  };

  const requestZod: ApiClient['requestZod'] = async (
    schema,
    requestOptions,
  ) => {
    const data = await request(requestOptions);
    const parsed = schema.safeParse(data);
    if (!parsed.success) {
      // Kontrak backend berubah = bug, jangan diteruskan diam-diam ke UI.
      throw new ApiError({
        message: 'Format respons server tidak sesuai kontrak',
        code: 'INVALID_RESPONSE',
        data: parsed.error.issues,
      });
    }
    return parsed.data;
  };

  return {request, requestZod};
}
