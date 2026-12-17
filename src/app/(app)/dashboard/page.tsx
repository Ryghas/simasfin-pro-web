import type {Metadata} from 'next';
import {Suspense} from 'react';

import {Pill} from '@/components/atoms/pill';
import {getCurrentUser} from '@/features/auth/queries';
import {PeriodParamsSchema} from '@/features/dashboard/period';
import {getDashboard} from '@/features/dashboard/queries';
import {formatDate, isoDateWib} from '@/lib/format';
import {buildTestId} from '@/lib/test-id';

import {DashboardView} from './_components/dashboard-view';
import {PeriodBar} from './_components/period-bar';

export const metadata: Metadata = {
  title: 'Dashboard',
};

const PAGE = 'dashboard';

// VIEWMODEL server: sesi + ?periode dibaca per request, lalu angka dihitung
// di server. View menerima view model yang sudah jadi.
async function DashboardContent({searchParams}: PageProps<'/dashboard'>) {
  const [user, rawParams] = await Promise.all([getCurrentUser(), searchParams]);
  const params = PeriodParamsSchema.parse({
    periode: rawParams.periode,
    dari: rawParams.dari,
    sampai: rawParams.sampai,
  });
  const {data, range, isSample} = getDashboard(user, params);

  return (
    <>
      <div className="ph">
        <div>
          <h1 data-testid={buildTestId(PAGE, 'title', 'page')}>Dashboard</h1>
          <div className="sub">{data.subtitle}</div>
        </div>
        {isSample ? (
          <div className="act">
            <Pill
              title="Angka dihitung dari data contoh fiktif sampai endpoint backend tersedia."
              data-testid={buildTestId(PAGE, 'lbl', 'sample_data')}>
              Data contoh
            </Pill>
          </div>
        ) : null}
      </div>
      <PeriodBar
        periodKey={params.periode}
        from={isoDateWib(range[0])}
        to={isoDateWib(range[1])}
        rangeLabel={`${formatDate(range[0])} – ${formatDate(range[1])}`}
      />
      <DashboardView data={data} />
    </>
  );
}

function DashboardSkeleton() {
  return (
    <div className="ph" aria-busy="true">
      <div>
        <h1>Dashboard</h1>
        <div className="sub">Memuat ringkasan…</div>
      </div>
    </div>
  );
}

export default function DashboardPage(props: PageProps<'/dashboard'>) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent {...props} />
    </Suspense>
  );
}
