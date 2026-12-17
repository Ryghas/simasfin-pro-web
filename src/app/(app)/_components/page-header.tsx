import type {ReactNode} from 'react';

import {Pill} from '@/components/atoms/pill';
import {buildTestId} from '@/lib/test-id';

/** Judul halaman (.ph di prototipe) + penanda data contoh + aksi kanan. */
export function PageHeader({
  page,
  title,
  subtitle,
  isSample,
  actions,
}: {
  /** Prefix test id halaman, mis. "worklist". */
  page: string;
  title: string;
  subtitle: ReactNode;
  isSample?: boolean;
  actions?: ReactNode;
}) {
  return (
    <div className="ph">
      <div>
        <h1 data-testid={buildTestId(page, 'title', 'page')}>{title}</h1>
        <div className="sub">{subtitle}</div>
      </div>
      {isSample || actions ? (
        <div className="act">
          {actions}
          {isSample ? (
            <Pill
              title="Data contoh fiktif sampai endpoint backend tersedia. Perubahan hilang saat server restart."
              data-testid={buildTestId(page, 'lbl', 'sample_data')}>
              Data contoh
            </Pill>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/** Kerangka judul selama data halaman dimuat. */
export function PageHeaderSkeleton({title}: {title: string}) {
  return (
    <div className="ph" aria-busy="true">
      <div>
        <h1>{title}</h1>
        <div className="sub">Memuat…</div>
      </div>
    </div>
  );
}
