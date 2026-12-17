import type {Metadata} from 'next';
import Link from 'next/link';
import {Suspense} from 'react';

import {FilterBar} from '@/components/molecules/filter-bar';
import {Pagination} from '@/components/molecules/pagination';
import {Segmented} from '@/components/molecules/segmented';
import {Pill} from '@/components/atoms/pill';
import {getCurrentUser} from '@/features/auth/queries';
import {CASE_GROUPS, type CaseGroup} from '@/features/pengajuan/case-list';
import {caseHref} from '@/features/pengajuan/case-view';
import {single} from '@/features/pengajuan/list-params';
import {getCaseList} from '@/features/pengajuan/queries';
import {buildTestId} from '@/lib/test-id';

import {ClickableRow} from '../_components/clickable-row';
import {PageHeader, PageHeaderSkeleton} from '../_components/page-header';

import {DateRangeFilter} from './_components/date-range-filter';

export const metadata: Metadata = {title: 'Semua Pengajuan'};

const PAGE = 'pengajuan';
type SearchParams = Record<string, string | string[] | undefined>;

function groupHref(params: SearchParams, group: CaseGroup) {
  const query = new URLSearchParams();
  Object.entries(single(params)).forEach(([key, value]) => {
    if (value && key !== 'hal' && key !== 'grup') {
      query.set(key, value);
    }
  });
  if (group !== 'semua') {
    query.set('grup', group);
  }
  const text = query.toString();
  return text ? `/pengajuan?${text}` : '/pengajuan';
}

// VIEWMODEL server: daftar pengajuan dalam cakupan pengguna + filter URL.
async function CaseListContent({searchParams}: PageProps<'/pengajuan'>) {
  const [user, params] = await Promise.all([getCurrentUser(), searchParams]);
  const {data, isSample} = getCaseList(user, params);

  return (
    <>
      <PageHeader
        page={PAGE}
        title="Semua Pengajuan"
        isSample={isSample}
        subtitle={
          <>
            Satu daftar untuk semua pengajuan, menggantikan Car Loan Summary dan
            Application Progress.
            {user.scope ? (
              <b>
                {' '}
                Hanya {user.scope.charAt(0).toLowerCase()}
                {user.scope.slice(1)}.
              </b>
            ) : null}
          </>
        }
      />
      <Segmented
        label="Kelompok pengajuan"
        active={data.group}
        testId={buildTestId(PAGE, 'tab', 'group')}
        items={(Object.keys(CASE_GROUPS) as CaseGroup[]).map((group) => ({
          key: group,
          label: CASE_GROUPS[group],
          count: data.groupCounts[group],
          href: groupHref(params, group),
        }))}
      />
      <FilterBar
        searchPlaceholder="Cari nomor aplikasi atau nama debitur"
        extraKeys={['dari', 'sampai']}
        testId={buildTestId(PAGE, 'form', 'filter')}
        selects={[
          {key: 'produk', label: 'Produk', options: data.options.products},
          {key: 'cabang', label: 'Cabang', options: data.options.branches},
          {key: 'tahap', label: 'Tahap', options: data.options.stages},
          {key: 'wilayah', label: 'Wilayah', options: data.options.regions},
          {
            key: 'sumber',
            label: 'Sumber',
            options: [
              {value: 'SHOWROOM', label: 'Showroom'},
              {value: 'CMO', label: 'CMO'},
            ],
          },
        ]}
      />
      <DateRangeFilter from={data.range.from} to={data.range.to} />
      <div className="card">
        <div className="tw">
          <table
            className="tbl"
            data-testid={buildTestId(PAGE, 'table', 'cases')}>
            <thead>
              <tr>
                <th>Aplikasi</th>
                <th>Status & posisi</th>
                <th>Pemegang</th>
                <th>Produk</th>
                <th>Cabang</th>
                <th className="r">Pokok hutang</th>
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
                      <div className="xs mut num">NIK {row.nik}</div>
                      <div className="xs mut">diajukan {row.submittedAt}</div>
                    </td>
                    <td>
                      <Pill tone={row.status.tone} title={row.status.title}>
                        {row.status.label}
                      </Pill>
                      <div className="xs mut" style={{marginTop: 3}}>
                        {row.position}
                      </div>
                      {row.returnedFrom ? (
                        <Pill
                          tone="amber"
                          size="xs"
                          title={row.returnTitle ?? undefined}>
                          ↩ dari {row.returnedFrom}
                        </Pill>
                      ) : null}
                    </td>
                    <td className="sm">{row.holder}</td>
                    <td>
                      {row.product}
                      <div className="xs mut">{row.tx}</div>
                    </td>
                    <td className="sm">
                      {row.branch}
                      <div className="xs mut">{row.region}</div>
                    </td>
                    <td className="num r nw">{row.principal}</td>
                  </ClickableRow>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="empty">
                    Tidak ada pengajuan yang cocok. Ubah atau hapus filter.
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

export default function CaseListPage(props: PageProps<'/pengajuan'>) {
  return (
    <Suspense fallback={<PageHeaderSkeleton title="Semua Pengajuan" />}>
      <CaseListContent {...props} />
    </Suspense>
  );
}
