import type {Metadata} from 'next';
import {connection} from 'next/server';
import {Suspense} from 'react';

import {getBackendHealth} from '@/features/health/queries';
import {buildTestId} from '@/lib/test-id';

import {
  BackendStatusCard,
  BackendStatusSkeleton,
} from './_components/backend-status-card';

export const metadata: Metadata = {
  title: 'Status Aplikasi',
};

// VIEWMODEL server — status backend dibaca per request (bukan saat build),
// jadi dibungkus Suspense supaya kerangka halaman tetap prerender.
async function BackendStatus() {
  await connection();
  const health = await getBackendHealth();
  return <BackendStatusCard health={health} />;
}

export default function StatusPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8 px-6 py-16">
      <header>
        <p className="text-sm font-medium text-zinc-500">Simasfin Pro Web</p>
        <h1
          data-testid={buildTestId('status', 'title', 'page')}
          className="mt-1 text-3xl font-semibold">
          Status Aplikasi
        </h1>
        <p className="mt-2 text-zinc-600">
          Halaman ini memastikan aplikasi dan koneksi ke backend sudah siap
          sebelum modul pertama dibangun.
        </p>
      </header>

      <Suspense fallback={<BackendStatusSkeleton />}>
        <BackendStatus />
      </Suspense>
    </main>
  );
}
