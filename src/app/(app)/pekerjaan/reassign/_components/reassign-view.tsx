'use client';

import Link from 'next/link';
import {useId} from 'react';

import {Modal} from '@/components/molecules/modal';
import {Button} from '@/components/atoms/button';
import {Select} from '@/components/atoms/input';
import {Pill} from '@/components/atoms/pill';
import {Toast} from '@/components/atoms/toast';
import {caseHref} from '@/features/pengajuan/case-view';
import {useReassign} from '@/features/pekerjaan/use-reassign';
import type {ReassignRowVM, ReassignVM} from '@/features/pekerjaan/view-model';
import {buildTestId} from '@/lib/test-id';

const PAGE = 'reassign';

function ReassignDialog({
  row,
  kindLabel,
  error,
  isPending,
  onCancel,
  onSubmit,
}: {
  row: ReassignRowVM | undefined;
  kindLabel: string;
  error: string | null;
  isPending: boolean;
  onCancel: () => void;
  onSubmit: (to: string, note: string) => void;
}) {
  const titleId = useId();
  return (
    <Modal
      open={row !== undefined}
      onClose={onCancel}
      labelledBy={titleId}
      testId={buildTestId(PAGE, 'modal', 'reassign')}>
      {row ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            onSubmit(
              String(form.get('to') ?? ''),
              String(form.get('note') ?? ''),
            );
          }}>
          <h2 id={titleId}>
            Reassign {kindLabel} · {row.id}
          </h2>
          <p className="sm mut m-0">
            {row.name} · sekarang <b>{row.current}</b>
          </p>
          <div className="fld mt-3">
            <label htmlFor="rs-to">
              Pindahkan ke <span className="req">*</span>
            </label>
            <Select
              id="rs-to"
              name="to"
              data-testid={buildTestId(PAGE, 'select', 'to')}>
              {row.candidates.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </Select>
          </div>
          <div className="fld mt-2">
            <label htmlFor="rs-note">
              Alasan <span className="req">*</span>
            </label>
            <textarea
              className="inp"
              id="rs-note"
              name="note"
              rows={2}
              maxLength={300}
              aria-invalid={error ? true : undefined}
              aria-describedby="rs-err"
              data-testid={buildTestId(PAGE, 'input', 'note')}
            />
            <div
              className="sm bad-t"
              id="rs-err"
              role="alert"
              style={{fontWeight: 600}}
              data-testid={buildTestId(PAGE, 'validation_error', 'note')}>
              {error}
            </div>
          </div>
          <div
            className="row mt-3"
            style={{justifyContent: 'flex-end', gap: 8}}>
            <Button variant="neutral" onClick={onCancel}>
              Batal
            </Button>
            <Button
              type="submit"
              disabled={isPending}
              data-testid={buildTestId(PAGE, 'btn', 'save')}>
              {isPending ? 'Menyimpan…' : 'Simpan'}
            </Button>
          </div>
        </form>
      ) : null}
    </Modal>
  );
}

/** Reassign marketing / surveyor untuk aplikasi cabang yang belum sampai CA. */
export function ReassignView({data}: {data: ReassignVM}) {
  const vm = useReassign(data.tab);
  const isMarketing = data.tab === 'marketing';
  const cols = isMarketing ? 5 : 7;

  return (
    <>
      <div className="card">
        <div className="tw">
          <table
            className="tbl"
            data-testid={buildTestId(PAGE, 'table', data.tab)}>
            <thead>
              <tr>
                <th>Aplikasi</th>
                {isMarketing ? <th>Dibuat</th> : null}
                <th>Role</th>
                {isMarketing ? null : (
                  <>
                    <th>Jadwal survey</th>
                    <th>Task survey dibuat</th>
                    <th>Melebihi batas waktu open task</th>
                  </>
                )}
                <th>
                  {isMarketing ? 'Marketing sekarang' : 'Surveyor sekarang'}
                </th>
                <th />
              </tr>
            </thead>
            <tbody>
              {data.rows.length ? (
                data.rows.map((row) => (
                  <tr
                    key={row.id}
                    data-testid={buildTestId(PAGE, 'row', row.id)}>
                    <td className="nw">
                      <Link href={caseHref(row.id)}>
                        <b className="num">{row.id}</b>
                      </Link>
                      <div className="sm mut">{row.name}</div>
                    </td>
                    {isMarketing ? (
                      <td className="sm nw">{row.createdAt}</td>
                    ) : null}
                    <td className="sm">{row.role}</td>
                    {row.survey ? (
                      <>
                        <td className="sm nw">{row.survey.scheduledAt}</td>
                        <td className="sm nw">{row.survey.taskAt}</td>
                        <td>
                          {row.survey.overdue ? (
                            <Pill tone="red">Ya</Pill>
                          ) : (
                            <Pill>Tidak</Pill>
                          )}
                        </td>
                      </>
                    ) : null}
                    <td className="sm">{row.current}</td>
                    <td>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => vm.open(row.id)}
                        data-testid={buildTestId(
                          PAGE,
                          'btn',
                          `reassign_${row.id}`,
                        )}>
                        Reassign
                      </Button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={cols} className="empty">
                    {isMarketing
                      ? 'Tidak ada aplikasi yang bisa dipindah.'
                      : 'Tidak ada task survey.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      <ReassignDialog
        key={vm.targetId ?? 'none'}
        row={data.rows.find((row) => row.id === vm.targetId)}
        kindLabel={isMarketing ? 'marketing' : 'surveyor'}
        error={vm.error}
        isPending={vm.isPending}
        onCancel={vm.close}
        onSubmit={vm.submit}
      />
      {vm.toast ? (
        <Toast
          message={vm.toast}
          testId={buildTestId(PAGE, 'alert', 'toast')}
        />
      ) : null}
    </>
  );
}
