import 'server-only';

import {z} from 'zod';

/**
 * Env server divalidasi Zod di satu tempat. Nilai kosong TIDAK dijadikan default diam-diam:
 * pemanggil menerima `ok: false` beserta alasannya dan wajib menampilkannya ke pemakai.
 */
const ServerEnvSchema = z.object({
  API_BASE_URL: z
    .url({
      message:
        'API_BASE_URL harus berupa URL lengkap, mis. https://api.example.com',
    })
    .transform((value) => value.replace(/\/+$/, '')),
  API_HEALTH_PATH: z.string().startsWith('/').default('/health'),
  API_TIMEOUT_MS: z.coerce.number().int().positive().default(15000),
});

export type ServerEnv = z.infer<typeof ServerEnvSchema>;

export type ServerEnvResult =
  {ok: true; env: ServerEnv} | {ok: false; issues: string[]};

export function readServerEnv(
  source: Record<string, string | undefined> = process.env,
): ServerEnvResult {
  const parsed = ServerEnvSchema.safeParse({
    // String kosong dianggap belum diisi, bukan URL tidak valid.
    API_BASE_URL: source.API_BASE_URL || undefined,
    API_HEALTH_PATH: source.API_HEALTH_PATH || undefined,
    API_TIMEOUT_MS: source.API_TIMEOUT_MS || undefined,
  });

  if (!parsed.success) {
    return {
      ok: false,
      issues: parsed.error.issues.map((issue) =>
        issue.code === 'invalid_type' && issue.input === undefined
          ? `${issue.path.join('.')} belum diisi di .env.local`
          : `${issue.path.join('.')}: ${issue.message}`,
      ),
    };
  }

  return {ok: true, env: parsed.data};
}
