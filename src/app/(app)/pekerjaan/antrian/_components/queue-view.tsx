'use client';

import Link from 'next/link';

import {ConfirmDialog} from '@/components/molecules/confirm-dialog';
import {Button} from '@/components/atoms/button';
import {Pill} from '@/components/atoms/pill';
import {Toast} from '@/components/atoms/toast';
import {caseHref} from '@/features/pengajuan/case-view';
import type {QueueVM} from '@/features/pekerjaan/view-model';
import {useTakeCase} from '@/features/pekerjaan/use-take-case';
import {buildTestId} from '@/lib/test-id';

import {SlaPill} from '../../../_components/sla-pill';

const PAGE = 'antrian';

/** Antrian CA Staff: FIFO, hanya kasus nomor 1 yang bisa diambil. */
export function QueueView({data}: {data: QueueVM}) {
  const vm = useTakeCase();
  const target = data.rows.find((row) => row.id === vm.pendingId);

  return (
    <>
      <div className="card">
        <div className="ch">
          <h2>Antrian CA</h2>
          <span className="mut sm">
            {data.total} kasus · {data.overSla} lewat SLA
          </span>
        </div>
        <div className="tw">
          <table
            className="tbl"
            data-testid={buildTestId(PAGE, 'table', 'queue')}>
            <thead>
              <tr>
                <th style={{width: 40}}>No.</th>
                <th>Aplikasi</th>
                <th>Masuk antrian</th>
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
                    style={row.isNext ? undefined : {opacity: 0.75}}
                    data-testid={buildTestId(PAGE, 'row', row.id)}>
                    <td className="num">{row.position}</td>
                    <td className="nw">
                      <Link href={caseHref(row.id)}>
                        <b className="num idl">{row.id}</b>
                      </Link>
                      <div className="sm mut">{row.name}</div>
                      {row.previousCa ? (
                        <div className="xs mut">
                          CA sebelumnya: {row.previousCa}
                        </div>
                      ) : null}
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
                      {row.inAt}
                      <div>
                        <SlaPill sla={row.sla} />
                      </div>
                    </td>
                    <td>
                      {row.product}
                      <div className="xs mut">{row.packageLabel}</div>
                    </td>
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
                      {row.isNext ? (
                        <Button
                          size="sm"
                          onClick={() => vm.askTake(row.id)}
                          data-testid={buildTestId(PAGE, 'btn', 'take')}>
                          Ambil
                        </Button>
                      ) : (
                        <span className="xs mut nw">menunggu giliran</span>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="empty">
                    {data.total
                      ? 'Tidak ada kasus yang cocok dengan filter.'
                      : 'Antrian kosong.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      <ConfirmDialog
        open={target !== undefined}
        title={`Ambil ${target?.id ?? ''}?`}
        confirmLabel="Ambil ke worklist"
        onCancel={vm.cancelTake}
        onConfirm={vm.confirmTake}
        isPending={vm.isPending}
        testId={buildTestId(PAGE, 'modal', 'take')}
        confirmTestId={buildTestId(PAGE, 'btn', 'take_confirm')}>
        {target ? (
          <>
            <p className="sm m-0">
              <b>{target.name}</b> · {target.product} · {target.branch} · PH{' '}
              {target.principal}
            </p>
            <p className="sm" style={{margin: '8px 0 0'}}>
              Kasus akan keluar dari Antrian CA dan masuk ke <b>Worklist</b>{' '}
              Anda. Setelah diambil, kasus tidak bisa dikembalikan ke antrian
              sendiri; hanya CA Sec. Head yang bisa memindahkannya ke CA lain.
            </p>
          </>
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
