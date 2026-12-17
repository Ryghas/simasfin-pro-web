import type {Metadata} from 'next';
import {Suspense} from 'react';

import {Segmented} from '@/components/molecules/segmented';
import {getCurrentUser} from '@/features/auth/queries';
import {getReassignList} from '@/features/pekerjaan/queries';
import {buildTestId} from '@/lib/test-id';

import {PageHeader, PageHeaderSkeleton} from '../../_components/page-header';

import {ReassignView} from './_components/reassign-view';

export const metadata: Metadata = {title: 'Reassign'};

const PAGE = 'reassign';

// VIEWMODEL server: hanya BM / Korwil; aplikasi cabang/wilayah sendiri yang
// belum sampai CA. Tab marketing/surveyor dibaca dari ?tab=.
async function ReassignContent({
  searchParams,
}: PageProps<'/pekerjaan/reassign'>) {
  const [user, params] = await Promise.all([getCurrentUser(), searchParams]);
  const {data, isSample} = getReassignList(user, params);

  return (
    <>
      <PageHeader
        page={PAGE}
        title="Reassign"
        subtitle="Pindahkan marketing atau surveyor untuk aplikasi cabang Anda yang belum sampai ke CA."
        isSample={isSample}
      />
      <Segmented
        label="Jenis reassign"
        active={data.tab}
        testId={buildTestId(PAGE, 'tab', 'kind')}
        items={[
          {
            key: 'marketing',
            label: 'Reassign Marketing',
            count: data.rows.length,
            href: '/pekerjaan/reassign',
          },
          {
            key: 'surveyor',
            label: 'Reassign Surveyor',
            count: data.rows.length,
            href: '/pekerjaan/reassign?tab=surveyor',
          },
        ]}
      />
      <ReassignView data={data} />
    </>
  );
}

export default function ReassignPage(props: PageProps<'/pekerjaan/reassign'>) {
  return (
    <Suspense fallback={<PageHeaderSkeleton title="Reassign" />}>
      <ReassignContent {...props} />
    </Suspense>
  );
}
