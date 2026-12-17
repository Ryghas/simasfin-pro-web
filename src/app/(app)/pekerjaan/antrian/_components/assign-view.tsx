'use client';

import Link from 'next/link';

import {ConfirmDialog} from '@/components/molecules/confirm-dialog';
import {Pagination} from '@/components/molecules/pagination';
import {Button} from '@/components/atoms/button';
import {Select} from '@/components/atoms/input';
import {Pill} from '@/components/atoms/pill';
import {Toast} from '@/components/atoms/toast';
import {caseHref} from '@/features/pengajuan/case-view';
import {useAssignBoard} from '@/features/pekerjaan/use-assign-board';
import type {AssignVM} from '@/features/pekerjaan/view-model';
import {buildTestId} from '@/lib/test-id';

import {SlaPill} from '../../../_components/sla-pill';

import {AssignDialog} from './assign-dialog';

const PAGE = 'antrian';

/** Assign ke CA (CA Sec. Head): tugaskan dari antrian atau pindahkan antar-CA. */
export function AssignView({data}: {data: AssignVM}) {
  const vm = useAssignBoard({defaultCa: data.cas[0]?.key ?? null});
  const allChecked =
    data.filteredIds.length > 0 &&
    data.filteredIds.every((id) => vm.selected.has(id));
  const bulkTarget = data.cas.find((ca) => ca.key === vm.bulkTo);

  return (
    <>
      {vm.selected.size ? (
        <div
          className="card pad mb-3"
          style={{
            display: 'flex',
            gap: 12,
            alignItems: 'center',
            flexWrap: 'wrap',
            borderColor: 'var(--red-t)',
          }}
          data-testid={buildTestId(PAGE, 'card', 'bulk')}>
          <b>{vm.selected.size} aplikasi dipilih</b>
          <label className="sm" htmlFor="bulk-to">
            Tugaskan ke
          </label>
          <Select
            id="bulk-to"
            size="sm"
            style={{width: 'auto'}}
            value={vm.bulkTo}
            onChange={(event) => vm.setBulkTo(event.target.value)}>
            {data.cas.map((ca) => (
              <option key={ca.key} value={ca.key}>
                {ca.name} · {ca.activeLoad} kasus aktif
              </option>
            ))}
          </Select>
          <Button
            size="sm"
            onClick={vm.askBulk}
            data-testid={buildTestId(PAGE, 'btn', 'bulk_assign')}>
            Tugaskan
          </Button>
          <Button variant="neutral" size="sm" onClick={vm.clearSelection}>
            Batalkan pilihan
          </Button>
        </div>
      ) : null}
      <div className="card">
        <div className="ch">
          <h2>Aplikasi di tahap CA</h2>
          <span className="mut sm">
            {data.page.total} aplikasi · {data.overSla} lewat SLA
          </span>
          {data.filteredIds.length ? (
            <label className="sm row" style={{marginLeft: 'auto'}}>
              <input
                type="checkbox"
                checked={allChecked}
                onChange={(event) =>
                  vm.selectAll(data.filteredIds, event.target.checked)
                }
                data-testid={buildTestId(PAGE, 'chk', 'select_all')}
              />{' '}
              Pilih semua ({data.filteredIds.length})
            </label>
          ) : null}
        </div>
        <div className="tw">
          <table
            className="tbl"
            data-testid={buildTestId(PAGE, 'table', 'assign')}>
            <thead>
              <tr>
                <th style={{width: 36}}>
                  <span className="sr-only">Pilih</span>
                </th>
                <th>Aplikasi</th>
                <th>Masuk tahap CA</th>
                <th>Pemegang</th>
                <th>Produk</th>
                <th>Cabang</th>
                <th className="r">Pokok hutang</th>
                <th>RAC</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {data.rows.length ? (
                data.rows.map((row) => (
                  <tr
                    key={row.id}
                    data-testid={buildTestId(PAGE, 'row', row.id)}>
                    <td>
                      <input
                        type="checkbox"
                        aria-label={`Pilih ${row.id}`}
                        checked={vm.selected.has(row.id)}
                        onChange={(event) =>
                          vm.toggle(row.id, event.target.checked)
                        }
                      />
                    </td>
                    <td className="nw">
                      <Link href={caseHref(row.id)}>
                        <b className="num idl">{row.id}</b>
                      </Link>
                      <div className="sm mut">{row.name}</div>
                      {row.returnedFrom ? (
                        <Pill
                          tone="amber"
                          size="xs"
                          title={row.returnTitle ?? undefined}>
                          ↩ dari {row.returnedFrom}
                        </Pill>
                      ) : null}
                    </td>
                    <td className="sm">
                      <span className="nw">{row.inAt}</span>
                      <div>
                        <SlaPill sla={row.sla} />
                      </div>
                    </td>
                    <td className="sm">
                      {row.ownerName ? (
                        <>
                          <b>{row.ownerName}</b>
                          <div className="xs mut">{row.ownerNote}</div>
                        </>
                      ) : (
                        <Pill>Pooling CA</Pill>
                      )}
                      <div className="xs" style={{marginTop: 3}}>
                        CA status: <b>{row.caStatus}</b>
                      </div>
                    </td>
                    <td>{row.product}</td>
                    <td className="sm">{row.branch}</td>
                    <td className="num r nw">{row.principal}</td>
                    <td>
                      {row.deviation ? (
                        <Pill tone="amber">Deviasi</Pill>
                      ) : (
                        <Pill tone="green">Normal</Pill>
                      )}
                    </td>
                    <td>
                      <Button
                        variant={row.ownerKey ? 'neutral' : 'outline'}
                        size="sm"
                        onClick={() => vm.openSingle(row.id)}
                        data-testid={buildTestId(
                          PAGE,
                          'btn',
                          `assign_${row.id}`,
                        )}>
                        {row.ownerKey ? 'Pindahkan' : 'Assign'}
                      </Button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={9} className="empty">
                    Tidak ada aplikasi.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination {...data.page} testId={buildTestId(PAGE, 'nav', 'pages')} />
      </div>
      <AssignDialog
        key={vm.single ?? 'none'}
        row={data.rows.find((row) => row.id === vm.single)}
        cas={data.cas}
        isPending={vm.isPending}
        error={vm.error}
        onCancel={vm.closeSingle}
        onAssign={vm.assignSingle}
      />
      <ConfirmDialog
        open={vm.bulkConfirm}
        title="Tugaskan kasus?"
        confirmLabel="Tugaskan"
        onCancel={vm.cancelBulk}
        onConfirm={vm.confirmBulk}
        isPending={vm.isPending}
        confirmTestId={buildTestId(PAGE, 'btn', 'bulk_confirm')}>
        {vm.selected.size} kasus akan masuk worklist {bulkTarget?.name}.
        {vm.error ? (
          <p className="sm bad-t" role="alert" style={{fontWeight: 600}}>
            {vm.error}
          </p>
        ) : null}
      </ConfirmDialog>
      {vm.toast ? (
        <Toast
          message={vm.toast}
          testId={buildTestId(PAGE, 'alert', 'toast')}
        />
      ) : null}
    </>
  );
}
