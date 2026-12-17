import type {Metadata} from 'next';

import {buildTestId} from '@/lib/test-id';

export const metadata: Metadata = {
  title: 'Dashboard',
};

const PAGE = 'dashboard';

/** Kerangka saja; isi dashboard (KPI, antrean, peringatan SLA) menyusul di PR menu Dashboard. */
export default function DashboardPage() {
  return (
    <div className="ph">
      <div>
        <h1 data-testid={buildTestId(PAGE, 'title', 'page')}>Dashboard</h1>
        <div className="sub">Ringkasan pekerjaan dan pipeline pengajuan.</div>
      </div>
    </div>
  );
}
