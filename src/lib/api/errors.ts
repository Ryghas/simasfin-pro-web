/**
 * Error terstruktur dari lapisan API. Bentuknya mengikuti `ApiError` di simasfin-app
 * supaya penanganan error web dan mobile bisa dibaca dengan cara yang sama.
 */
export type ApiErrorCode =
  | 'HTTP_ERROR'
  | 'NETWORK_ERROR'
  | 'TIMEOUT'
  | 'INVALID_RESPONSE'
  | (string & {});

interface ApiErrorInit {
  message: string;
  code: ApiErrorCode;
  status?: number;
  requestId?: string;
  data?: unknown;
  cause?: unknown;
}

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status?: number;
  readonly requestId?: string;
  readonly data?: unknown;

  constructor({message, code, status, requestId, data, cause}: ApiErrorInit) {
    super(message, {cause});
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.requestId = requestId;
    this.data = data;
  }

  get isNetworkError() {
    return this.code === 'NETWORK_ERROR';
  }

  get isTimeout() {
    return this.code === 'TIMEOUT';
  }
}

/** Sama dengan simasfin-app: jaringan, timeout, dan 5xx layak dicoba ulang; 4xx tidak. */
export function isRetryableError(error: unknown): boolean {
  if (!(error instanceof ApiError)) {
    return false;
  }
  if (error.isNetworkError || error.isTimeout) {
    return true;
  }
  return error.status !== undefined && error.status >= 500;
}
