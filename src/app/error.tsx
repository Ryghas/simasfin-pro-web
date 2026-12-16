'use client';

import {useEffect} from 'react';

interface ErrorPageProps {
  error: unknown;
  retry: () => void;
}

export default function ErrorPage({error, retry}: ErrorPageProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest =
    error instanceof Error &&
    'digest' in error &&
    typeof error.digest === 'string'
      ? error.digest
      : null;

  return (
    <main
      role="alert"
      data-testid="app_alert_error"
      className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-2xl font-semibold">Terjadi kesalahan</h1>
      <p className="text-zinc-600">
        Halaman gagal dimuat. Coba lagi; bila masih gagal, laporkan kode di
        bawah ke tim.
      </p>
      {digest ? (
        <code className="font-mono text-xs text-zinc-500">{digest}</code>
      ) : null}
      <button
        type="button"
        onClick={retry}
        data-testid="app_btn_retry"
        className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700">
        Coba lagi
      </button>
    </main>
  );
}
