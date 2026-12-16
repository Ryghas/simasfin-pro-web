import 'server-only';

import {createApiClient} from '@/lib/api/client';
import {ApiError} from '@/lib/api/errors';
import {readServerEnv} from '@/lib/env';

import type {BackendHealth} from './schema';

/**
 * MODEL (baca) — cek apakah backend bisa dihubungi. Tidak pernah melempar: setiap kegagalan
 * dikembalikan sebagai state `down`/`unconfigured` supaya UI wajib menampilkannya.
 */
export async function getBackendHealth(): Promise<BackendHealth> {
  const envResult = readServerEnv();
  if (!envResult.ok) {
    return {state: 'unconfigured', issues: envResult.issues};
  }

  const {API_BASE_URL, API_HEALTH_PATH, API_TIMEOUT_MS} = envResult.env;
  const url = `${API_BASE_URL}${API_HEALTH_PATH}`;
  const client = createApiClient({
    baseURL: API_BASE_URL,
    timeoutMs: API_TIMEOUT_MS,
  });
  const startedAt = performance.now();
  const elapsed = () => Math.round(performance.now() - startedAt);

  try {
    await client.request({path: API_HEALTH_PATH, init: {cache: 'no-store'}});
    return {state: 'up', url, status: 200, latencyMs: elapsed()};
  } catch (error) {
    if (error instanceof ApiError) {
      return {
        state: 'down',
        url,
        code: error.code,
        status: error.status,
        message: error.message,
        latencyMs: elapsed(),
      };
    }
    throw error;
  }
}
