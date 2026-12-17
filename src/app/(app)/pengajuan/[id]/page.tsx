import type {Metadata} from 'next';
import Link from 'next/link';
import {connection} from 'next/server';
import {Suspense} from 'react';

import {InfoIcon, LeftIcon, WarnIcon} from '@/components/atoms/icons';
import {Pill} from '@/components/atoms/pill';
import {getCurrentUser} from '@/features/auth/queries';
import {getCaseDetail} from '@/features/pengajuan/queries';
import {cx} from '@/lib/class-names';
import {buildTestId} from '@/lib/test-id';

import {PageHeaderSkeleton} from '../../_components/page-header';
import {SlaPill} from '../../_components/sla-pill';

import {FlowCard} from './_components/flow-card';
import {HistoryTab} from './_components/history-tab';
import {RiskGrid} from './_components/risk-grid';
import {SummaryTab} from './_components/summary-tab';
import {TakeCaseButton} from './_components/take-case-button';

const PAGE = 'case';

const TABS = {
  ringkasan: 'Ringkasan',
  progress: 'Application Progress',
} as const;
type TabKey = keyof typeof TABS;

export async function generateMetadata({
  params,
}: PageProps<'/pengajuan/[id]'>): Promise<Metadata> {
  const {id} = await params;
  return {title: `Pengajuan ${id}`};
}

// VIEWMODEL server: satu kasus dalam cakupan pengguna, tab aktif dari URL.
async function CaseWorkspace({
  params,
  searchParams,
}: PageProps<'/pengajuan/[id]'>) {
  const [user, {id}, query] = await Promise.all([
    getCurrentUser(),
    params,
    searchParams,
  ]);
  const {data: c, isSample} = getCaseDetail(user, id);
  const tab: TabKey = query.tab === 'progress' ? 'progress' : 'ringkasan';

  return (
    <>
      <div className="ph" style={{alignItems: 'flex-start'}}>
        <Link
          href="/pengajuan"
          className="backb"
          aria-label="Kembali ke Semua Pengajuan"
          title="Kembali ke Semua Pengajuan"
          data-testid={buildTestId(PAGE, 'btn', 'back')}>
          <LeftIcon size={18} />
        </Link>
        <div style={{flex: 1, minWidth: 0}}>
          <h1 data-testid={buildTestId(PAGE, 'title', 'page')}>
            <span className="num">{c.id}</span> · {c.name}
          </h1>
          <div className="sub">{c.subtitle}</div>
          <div className="row mt-2" style={{gap: 6, flexWrap: 'wrap'}}>
            <Pill tone={c.status.tone} title={c.status.title}>
              {c.status.label}
            </Pill>
            {c.deviation ? <Pill tone="amber">Deviasi</Pill> : null}
          </div>
        </div>
        <div className="act">
          {c.sla ? (
            <span className="row" style={{gap: 6}}>
              <span className="xs mut">SLA {c.sla.stage}</span>
              <SlaPill sla={c.sla} />
            </span>
          ) : null}
          {user.role === 'CA' ? (
            <TakeCaseButton id={c.id} name={c.name} canTake={c.canTake} />
          ) : null}
          {isSample ? (
            <Pill title="Data contoh fiktif sampai endpoint backend tersedia. Perubahan hilang saat server restart.">
              Data contoh
            </Pill>
          ) : null}
        </div>
      </div>

      {c.where ? (
        <div
          className="note mb-3"
          data-testid={buildTestId(PAGE, 'lbl', 'where')}>
          <InfoIcon size={18} />
          <div>{c.where}</div>
        </div>
      ) : null}
      {c.returnNote ? (
        <div className="note ret mb-3">
          <span aria-hidden>↩</span>
          <div>
            <b>{c.returnNote.label}</b> dari {c.returnNote.from} oleh{' '}
            {c.returnNote.by}, {c.returnNote.at}: “{c.returnNote.note}”
          </div>
        </div>
      ) : null}
      {c.stageNote ? (
        <div className="note n-warn mb-3">
          <WarnIcon size={18} />
          <div>{c.stageNote}</div>
        </div>
      ) : null}

      <RiskGrid risk={c.risk} />

      <div className="split">
        <div className="card">
          <nav className="tabs" aria-label="Bagian kasus">
            {(Object.keys(TABS) as TabKey[]).map((key) => (
              <Link
                key={key}
                href={
                  key === 'ringkasan'
                    ? `/pengajuan/${c.id}`
                    : `/pengajuan/${c.id}?tab=${key}`
                }
                scroll={false}
                className={cx(tab === key && 'on')}
                aria-current={tab === key ? 'page' : undefined}
                data-testid={buildTestId(PAGE, 'tab', key)}>
                {TABS[key]}
              </Link>
            ))}
          </nav>
          <div className="pad">
            {tab === 'ringkasan' ? (
              <SummaryTab summary={c.summary} />
            ) : (
              <HistoryTab history={c.history} />
            )}
          </div>
        </div>
        <aside className="side-panel" aria-label="Alur persetujuan">
          <FlowCard flow={c.flow} />
        </aside>
      </div>
    </>
  );
}

/**
 * Penanda dinamis: judul tab memakai nomor aplikasi dari `params`, dan halaman
 * ini memang per-request (sesi, cakupan cabang). Tanpa penanda, Cache
 * Components menolak generateMetadata() yang membaca params, baik saat build
 * maupun saat validasi prefetch di dev.
 */
async function DynamicMarker() {
  await connection();
  return null;
}

export default function CaseWorkspacePage(props: PageProps<'/pengajuan/[id]'>) {
  return (
    <>
      <Suspense fallback={null}>
        <DynamicMarker />
      </Suspense>
      <Suspense fallback={<PageHeaderSkeleton title="Memuat pengajuan" />}>
        <CaseWorkspace {...props} />
      </Suspense>
    </>
  );
}
