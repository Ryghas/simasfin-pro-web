'use client';

import {usePathname, useRouter, useSearchParams} from 'next/navigation';
import {useTransition} from 'react';

/**
 * Ubah query string halaman ini tanpa scroll ke atas. Nilai kosong menghapus
 * parameternya. Dipakai filter, paginasi, dan tab supaya state layar ada di
 * URL (bisa dibagikan, dihitung di server).
 */
export function useUrlParams() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  function hrefWith(next: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(next).forEach(([key, value]) => {
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
    });
    const query = params.toString();
    return query ? `${pathname}?${query}` : pathname;
  }

  function update(next: Record<string, string | null>) {
    startTransition(() => {
      router.replace(hrefWith(next), {scroll: false});
    });
  }

  return {searchParams, hrefWith, update, isPending};
}
