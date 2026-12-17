import type {Metadata} from 'next';
import Link from 'next/link';
import {Suspense} from 'react';

import {FilterBar} from '@/components/molecules/filter-bar';
import {Pagination} from '@/components/molecules/pagination';
import {Pill} from '@/components/atoms/pill';
import {getCurrentUser} from '@/features/auth/queries';
import {caseHref} from '@/features/pengajuan/case-view';
import {getDoneList} from '@/features/pekerjaan/queries';
import {DONE_POSITIONS} from '@/features/pekerjaan/view-model';
import {buildTestId} from '@/lib/test-id';

import {ClickableRow} from '../../_components/clickable-row';
import {PageHeader, PageHeaderSkeleton} from '../../_components/page-header';

export const metadata: Metadata = {title: 'Sudah Diproses'};

const PAGE = 'sudah_diproses';

// VIEWMODEL server: kasus yang pernah diputus pengguna + posisinya sekarang.
async function DoneContent({
  searchParams,
}: PageProps<'/pekerjaan/sudah-diproses'>) {
  const [user, params] = await Promise.all([getCurrentUser(), searchParams]);
  const {data, isSample} = getDoneList(user, params);

  return (
    <>
      <PageHeader
        page={PAGE}
        title="Sudah Diproses"
        subtitle="Kasus yang pernah Anda putuskan, dengan posisinya sekarang."
        isSample={isSample}
      />
      <FilterBar
        searchPlaceholder="Cari nomor aplikasi atau nama debitur"
        testId={buildTestId(PAGE, 'form', 'filter')}
        selects={[
          {
            key: 'produk',
            label: 'Produk',
            options: [
              {value: 'Mobil', label: 'Mobil'},
              {value: 'Motor', label: 'Motor'},
            ],
          },
          {
            key: 'keputusan',
            label: 'Keputusan Anda',
            options: data.decisionOptions,
          },
          {
            key: 'posisi',
            label: 'Posisi',
            options: Object.entries(DONE_POSITIONS).map(([value, label]) => ({
              value,
              label,
            })),
          },
        ]}
      />
      <div className="card">
        <div className="tw">
          <table
            className="tbl"
            data-testid={buildTestId(PAGE, 'table', 'cases')}>
            <thead>
              <tr>
                <th>Aplikasi</th>
                <th>Produk</th>
                <th>Keputusan Anda</th>
                <th>Posisi sekarang</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.length ? (
                data.rows.map((row) => (
                  <ClickableRow
                    key={row.id}
                    href={caseHref(row.id)}
                    testId={buildTestId(PAGE, 'row', row.id)}>
                    <td className="nw">
                      <Link href={caseHref(row.id)} className="rowfill">
                        <b className="num idl">{row.id}</b>
                      </Link>
                      <div className="sm mut">{row.name}</div>
                    </td>
                    <td>{row.product}</td>
                    <td>
                      <Pill>{row.decision}</Pill>
                      <div className="sm mut">{row.decidedAt}</div>
                    </td>
                    <td>{row.position}</td>
                    <td>
                      <Pill tone={row.status.tone} title={row.status.title}>
                        {row.status.label}
                      </Pill>
                      <div className="xs mut" style={{marginTop: 3}}>
                        diperbarui {row.updatedAt}
                      </div>
                    </td>
                  </ClickableRow>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="empty">
                    {data.all
                      ? 'Tidak ada kasus yang cocok dengan filter.'
                      : 'Belum ada kasus yang Anda proses.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination {...data.page} testId={buildTestId(PAGE, 'nav', 'pages')} />
      </div>
    </>
  );
}

export default function DonePage(
  props: PageProps<'/pekerjaan/sudah-diproses'>,
) {
  return (
    <Suspense fallback={<PageHeaderSkeleton title="Sudah Diproses" />}>
      <DoneContent {...props} />
    </Suspense>
  );
}
