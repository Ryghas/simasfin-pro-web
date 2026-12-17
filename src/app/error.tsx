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
      className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-2xl font-semibold">Terjadi kesalahan</h1>
      <p className="mut">
        Halaman gagal dimuat. Coba lagi; bila masih gagal, laporkan kode di
        bawah ke tim.
      </p>
      {digest ? <code className="font-mono text-xs mut">{digest}</code> : null}
      <button
        type="button"
        onClick={retry}
        data-testid="app_btn_retry"
        className="btn btn-p">
        Coba lagi
      </button>
    </main>
  );
}
