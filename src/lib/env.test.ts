import {describe, expect, it} from 'vitest';

import {readServerEnv} from './env';

describe('readServerEnv', () => {
  it('melaporkan API_BASE_URL yang belum diisi, bukan memakai default palsu', () => {
    const result = readServerEnv({API_BASE_URL: ''});
    expect(result).toEqual({
      ok: false,
      issues: ['API_BASE_URL belum diisi di .env.local'],
    });
  });

  it('menolak URL tidak valid', () => {
    const result = readServerEnv({
      API_BASE_URL: 'bukan-url',
    });
    expect(result.ok).toBe(false);
  });

  it('membuang slash di akhir dan mengisi default', () => {
    const result = readServerEnv({
      API_BASE_URL: 'https://api.example.com/',
    });
    expect(result).toEqual({
      ok: true,
      env: {
        API_BASE_URL: 'https://api.example.com',
        API_HEALTH_PATH: '/health',
        API_TIMEOUT_MS: 15000,
      },
    });
  });
});
