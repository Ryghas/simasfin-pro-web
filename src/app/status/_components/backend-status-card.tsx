import type {BackendHealth} from '@/features/health/schema';
import {buildTestId} from '@/lib/test-id';

const PAGE = 'status';

interface BackendStatusCardProps {
  health: BackendHealth;
}

/** VIEW murni — props masuk, tidak ada fetch/env di sini. */
export function BackendStatusCard({health}: BackendStatusCardProps) {
  if (health.state === 'unconfigured') {
    return (
      <section
        role="alert"
        data-testid={buildTestId(PAGE, 'alert', 'backend_unconfigured')}
        className="rounded-lg border border-amber-300 bg-amber-50 p-5 text-amber-900">
        <h2 className="font-semibold">Backend belum dikonfigurasi</h2>
        <ul className="mt-2 list-disc pl-5 text-sm">
          {health.issues.map((issue) => (
            <li key={issue}>{issue}</li>
          ))}
        </ul>
        <p className="mt-3 text-sm">
          Salin <code className="font-mono">.env.example</code> ke{' '}
          <code className="font-mono">.env.local</code>, isi nilainya, lalu
          jalankan ulang <code className="font-mono">pnpm dev</code>.
        </p>
      </section>
    );
  }

  if (health.state === 'down') {
    return (
      <section
        role="alert"
        data-testid={buildTestId(PAGE, 'alert', 'backend_down')}
        className="rounded-lg border border-red-300 bg-red-50 p-5 text-red-900">
        <h2 className="font-semibold">Backend tidak dapat dihubungi</h2>
        <p className="mt-2 text-sm">{health.message}</p>
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xs">
          <dt>URL</dt>
          <dd className="font-mono break-all">{health.url}</dd>
          <dt>Kode</dt>
          <dd className="font-mono">
            {health.code}
            {health.status ? ` (${health.status})` : ''}
          </dd>
        </dl>
      </section>
    );
  }

  return (
    <section
      data-testid={buildTestId(PAGE, 'card', 'backend_up')}
      className="rounded-lg border border-emerald-300 bg-emerald-50 p-5 text-emerald-900">
      <h2 className="font-semibold">Backend terhubung</h2>
      <p className="mt-2 font-mono text-xs break-all">{health.url}</p>
      <p className="mt-1 text-sm">Waktu respons {health.latencyMs} ms</p>
    </section>
  );
}

export function BackendStatusSkeleton() {
  return (
    <div
      aria-busy="true"
      data-testid={buildTestId(PAGE, 'card', 'backend_loading')}
      className="h-28 animate-pulse rounded-lg bg-zinc-100"
    />
  );
}
