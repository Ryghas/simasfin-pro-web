import type {Metadata} from 'next';
import {Suspense} from 'react';

import {FilterBar} from '@/components/molecules/filter-bar';
import {Pagination} from '@/components/molecules/pagination';
import {ButtonLink} from '@/components/atoms/button';
import {getCurrentUser} from '@/features/auth/queries';
import {getWorklist} from '@/features/pekerjaan/queries';
import {yesNoOptions} from '@/features/pekerjaan/view-model';
import {buildTestId} from '@/lib/test-id';

import {CaseTable} from '../../_components/case-table';
import {PageHeader, PageHeaderSkeleton} from '../../_components/page-header';

export const metadata: Metadata = {title: 'Worklist'};

const PAGE = 'worklist';

// VIEWMODEL server: sesi + filter URL → view model siap tampil.
async function WorklistContent({
  searchParams,
}: PageProps<'/pekerjaan/worklist'>) {
  const [user, params] = await Promise.all([getCurrentUser(), searchParams]);
  const {data, isSample} = getWorklist(user, params);
  const queueLink = data.queueCount ? (
    <ButtonLink
      href="/pekerjaan/antrian"
      variant="outline"
      data-testid={buildTestId(PAGE, 'btn', 'queue')}>
      Antrian ({data.queueCount})
    </ButtonLink>
  ) : null;

  return (
    <>
      <PageHeader
        page={PAGE}
        title="Worklist"
        subtitle={data.subtitle}
        isSample={isSample}
        actions={queueLink}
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
          {key: 'tahap', label: 'Tahap', options: data.stageOptions},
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
          {
            key: 'kembali',
            label: 'Dikembalikan',
            options: yesNoOptions('Ya, dikembalikan'),
          },
        ]}
      />
      <div className="card">
        <CaseTable
          rows={data.rows}
          testId={buildTestId(PAGE, 'table', 'cases')}
          empty={
            data.all === 0 ? (
              <>
                Worklist kosong.
                {data.queueCount ? (
                  <>
                    {' '}
                    Ada {data.queueCount} kasus di{' '}
                    <ButtonLink
                      href="/pekerjaan/antrian"
                      variant="neutral"
                      size="sm">
                      Antrian
                    </ButtonLink>
                    .
                  </>
                ) : null}
              </>
            ) : (
              'Tidak ada kasus yang cocok dengan filter.'
            )
          }
        />
        <Pagination {...data.page} testId={buildTestId(PAGE, 'nav', 'pages')} />
      </div>
    </>
  );
}

export default function WorklistPage(props: PageProps<'/pekerjaan/worklist'>) {
  return (
    <Suspense fallback={<PageHeaderSkeleton title="Worklist" />}>
      <WorklistContent {...props} />
    </Suspense>
  );
}
