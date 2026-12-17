'use client';

import Link from 'next/link';

import {Select} from '@/components/atoms/input';
import {useUrlParams} from '@/lib/use-url-params';

const PAGE_SIZES = [10, 20, 50, 0];

interface PaginationProps {
  total: number;
  page: number;
  pages: number;
  /** 0 = semua baris. */
  per: number;
  testId?: string;
}

/** Kaki tabel: pilihan baris per halaman, ringkasan, dan nomor halaman (URL ?hal=&baris=). */
export function Pagination({total, page, pages, per, testId}: PaginationProps) {
  const {hrefWith, update} = useUrlParams();
  const from = total ? (per ? (page - 1) * per + 1 : 1) : 0;
  const to = per ? Math.min(total, page * per) : total;
  const pageHref = (n: number) => hrefWith({hal: n > 1 ? String(n) : null});

  return (
    <div className="tfoot" data-testid={testId}>
      <div className="row">
        <Select
          size="sm"
          style={{width: 'auto'}}
          aria-label="Baris per halaman"
          value={String(per)}
          onChange={(event) =>
            update({
              baris: event.target.value === '10' ? null : event.target.value,
              hal: null,
            })
          }>
          {PAGE_SIZES.map((size) => (
            <option key={size} value={size}>
              {size ? `${size} baris` : 'Semua'}
            </option>
          ))}
        </Select>
        <span>
          {total
            ? `Menampilkan ${from}–${to} dari ${total} data`
            : 'Tidak ada data'}
        </span>
      </div>
      {pages > 1 ? (
        <nav className="pager" aria-label="Halaman">
          {page > 1 ? (
            <Link
              href={pageHref(page - 1)}
              aria-label="Sebelumnya"
              scroll={false}>
              ‹
            </Link>
          ) : (
            <span aria-disabled="true">‹</span>
          )}
          {Array.from({length: pages}, (_, i) => i + 1).map((n) => (
            <Link
              key={n}
              href={pageHref(n)}
              className={n === page ? 'on' : undefined}
              aria-current={n === page ? 'page' : undefined}
              scroll={false}>
              {n}
            </Link>
          ))}
          {page < pages ? (
            <Link
              href={pageHref(page + 1)}
              aria-label="Berikutnya"
              scroll={false}>
              ›
            </Link>
          ) : (
            <span aria-disabled="true">›</span>
          )}
        </nav>
      ) : null}
    </div>
  );
}
