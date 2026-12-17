import type {Metadata} from 'next';
import Link from 'next/link';
import {Suspense} from 'react';

import {
  FilterBar,
  type SelectFilterDef,
} from '@/components/molecules/filter-bar';
import {Segmented} from '@/components/molecules/segmented';
import {InfoIcon} from '@/components/atoms/icons';
import {getCurrentUser} from '@/features/auth/queries';
import type {SessionUser} from '@/features/auth/schema';
import {single} from '@/features/pengajuan/list-params';
import {
  getAssignBoard,
  getCaQueue,
  requireWorkAccess,
} from '@/features/pekerjaan/queries';
import {ASSIGN_GROUPS, type AssignGroup} from '@/features/pekerjaan/view-model';
import {cx} from '@/lib/class-names';
import {buildTestId} from '@/lib/test-id';

import {PageHeader, PageHeaderSkeleton} from '../../_components/page-header';

import {AssignView} from './_components/assign-view';
import {QueueView} from './_components/queue-view';

export const metadata: Metadata = {title: 'Antrian'};

const PAGE = 'antrian';
type SearchParams = Record<string, string | string[] | undefined>;

const PRODUCT_FILTER: SelectFilterDef = {
  key: 'produk',
  label: 'Produk',
  options: [
    {value: 'Mobil', label: 'Mobil'},
    {value: 'Motor', label: 'Motor'},
  ],
};

const GROUP_LABEL: Record<AssignGroup, string> = {
  semua: 'Semua',
  antrian: 'Di antrian',
  diambil: 'Sudah diambil CA',
};

/** Query string baru dari parameter sekarang (untuk link tab & kartu CA). */
function hrefWith(params: SearchParams, next: Record<string, string | null>) {
  const query = new URLSearchParams();
  Object.entries({...single(params), ...next}).forEach(([key, value]) => {
    if (value && key !== 'hal') {
      query.set(key, value);
    }
  });
  const text = query.toString();
  return text ? `/pekerjaan/antrian?${text}` : '/pekerjaan/antrian';
}

function CaQueueScreen({
  user,
  params,
}: {
  user: SessionUser;
  params: SearchParams;
}) {
  const {data, isSample} = getCaQueue(user, params);
  return (
    <>
      <PageHeader
        page={PAGE}
        title="Antrian CA Staff"
        isSample={isSample}
        subtitle="Urut dari yang paling lama menunggu (atas) sampai yang terbaru (bawah). Ambil kasus paling atas ke worklist Anda. Kasus yang sudah masuk worklist tidak dibatasi."
      />
      <FilterBar
        searchPlaceholder="Cari nomor aplikasi atau nama debitur"
        testId={buildTestId(PAGE, 'form', 'filter')}
        selects={[
          PRODUCT_FILTER,
          {
            key: 'sla',
            label: 'SLA',
            options: [
              {value: 'over', label: 'Lewat SLA'},
              {value: 'near', label: 'Mendekati'},
              {value: 'ok', label: 'Aman'},
            ],
          },
          {
            key: 'rac',
            label: 'RAC',
            options: [
              {value: 'deviasi', label: 'Deviasi'},
              {value: 'normal', label: 'Normal'},
            ],
          },
          {key: 'cabang', label: 'Cabang', options: data.branchOptions},
        ]}
      />
      {data.rows.length < data.total ? (
        <div className="note n-info mb-3" role="status">
          <InfoIcon size={18} />
          <div>
            Menampilkan {data.rows.length} dari {data.total} kasus. Urutan FIFO
            tetap dihitung dari seluruh antrian: yang bisa diambil hanya kasus
            nomor 1.
          </div>
        </div>
      ) : null}
      <QueueView data={data} />
    </>
  );
}

function AssignScreen({
  user,
  params,
}: {
  user: SessionUser;
  params: SearchParams;
}) {
  const {data, isSample} = getAssignBoard(user, params);
  return (
    <>
      <PageHeader
        page={PAGE}
        title="Assign Aplikasi ke CA"
        isSample={isSample}
        subtitle="Semua aplikasi di tahap CA: yang masih di antrian CA dan yang sudah dipegang CA. Tugaskan aplikasi di antrian, atau pindahkan aplikasi yang sudah diambil ke CA lain."
      />
      <Segmented
        label="Kelompok aplikasi"
        active={data.group}
        testId={buildTestId(PAGE, 'tab', 'group')}
        items={ASSIGN_GROUPS.map((group) => ({
          key: group,
          label: GROUP_LABEL[group],
          count: data.groupCounts[group],
          href: hrefWith(params, {grup: group === 'semua' ? null : group}),
        }))}
      />
      <div className="kpis mb-3">
        {data.cas.map((ca) => {
          const active = data.caFilter === ca.key;
          return (
            <Link
              key={ca.key}
              href={hrefWith(params, {
                ca: active ? null : ca.key,
                grup: active ? null : 'diambil',
              })}
              scroll={false}
              className={cx('kpi', active && 'on')}
              style={active ? {borderColor: 'var(--red-t)'} : undefined}
              aria-current={active ? 'true' : undefined}
              data-testid={buildTestId(PAGE, 'card', `ca_${ca.key}`)}>
              <span className="l">{ca.name}</span>
              <span className="v">{ca.inCa}</span>
              <span className="d">
                kasus di worklist · {ca.activeLoad} aktif total
              </span>
            </Link>
          );
        })}
      </div>
      <FilterBar
        searchPlaceholder="Cari nomor atau nama"
        testId={buildTestId(PAGE, 'form', 'filter')}
        selects={[
          PRODUCT_FILTER,
          {
            key: 'ca',
            label: 'Pemegang',
            options: data.cas.map((ca) => ({value: ca.key, label: ca.name})),
          },
        ]}
      />
      <AssignView key={JSON.stringify(single(params))} data={data} />
    </>
  );
}

// VIEWMODEL server: satu URL, dua layar. CA melihat antrian FIFO; CA Sec.
// Head melihat papan penugasan. Peran lain dikembalikan ke Worklist.
async function AntrianContent({searchParams}: PageProps<'/pekerjaan/antrian'>) {
  const [user, params] = await Promise.all([getCurrentUser(), searchParams]);
  requireWorkAccess(user, ['CA', 'CASH']);
  return user.role === 'CASH' ? (
    <AssignScreen user={user} params={params} />
  ) : (
    <CaQueueScreen user={user} params={params} />
  );
}

export default function AntrianPage(props: PageProps<'/pekerjaan/antrian'>) {
  return (
    <Suspense fallback={<PageHeaderSkeleton title="Antrian" />}>
      <AntrianContent {...props} />
    </Suspense>
  );
}
