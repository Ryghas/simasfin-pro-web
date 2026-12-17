'use client';

import {useId, useState} from 'react';

import {Modal} from '@/components/molecules/modal';
import {Button} from '@/components/atoms/button';
import type {AssignRowVM, CaOptionVM} from '@/features/pekerjaan/view-model';
import {buildTestId} from '@/lib/test-id';

const PAGE = 'antrian';

/** Dialog assign / pindahkan satu aplikasi ke CA lain. */
export function AssignDialog({
  row,
  cas,
  isPending,
  error,
  onCancel,
  onAssign,
}: {
  row: AssignRowVM | undefined;
  cas: CaOptionVM[];
  isPending: boolean;
  error: string | null;
  onCancel: () => void;
  onAssign: (to: string) => void;
}) {
  const titleId = useId();
  const choices = cas.filter((ca) => ca.key !== row?.ownerKey);
  const [to, setTo] = useState<string | null>(null);
  const chosen =
    to && choices.some((ca) => ca.key === to) ? to : choices[0]?.key;

  return (
    <Modal
      open={row !== undefined}
      onClose={onCancel}
      labelledBy={titleId}
      testId={buildTestId(PAGE, 'modal', 'assign')}>
      {row ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (chosen) {
              onAssign(chosen);
            }
          }}>
          <h2 id={titleId}>
            {row.ownerKey ? 'Pindahkan ke CA lain' : 'Assign ke CA'} · {row.id}
          </h2>
          <p className="sm mut m-0">
            {row.name} · {row.product} · {row.branch} · PH {row.principal}
            {row.ownerName ? (
              <>
                {' '}
                · sekarang dipegang <b>{row.ownerName}</b>
              </>
            ) : (
              ' · di antrian CA'
            )}
          </p>
          <fieldset className="fld" style={{border: 0, padding: 0}}>
            <legend className="lb">Pilih CA</legend>
            <div className="ck" style={{display: 'grid', gap: 6}}>
              {choices.map((ca) => (
                <label key={ca.key}>
                  <input
                    type="radio"
                    name="assign-to"
                    value={ca.key}
                    checked={chosen === ca.key}
                    onChange={() => setTo(ca.key)}
                    data-testid={buildTestId(PAGE, 'radio', `ca_${ca.key}`)}
                  />{' '}
                  {ca.name}{' '}
                  <span className="xs mut">· {ca.activeLoad} kasus aktif</span>
                </label>
              ))}
            </div>
          </fieldset>
          {error ? (
            <p className="sm bad-t" role="alert" style={{fontWeight: 600}}>
              {error}
            </p>
          ) : null}
          <div className="ft">
            <Button variant="neutral" onClick={onCancel}>
              Batal
            </Button>
            <Button
              type="submit"
              disabled={isPending || !chosen}
              data-testid={buildTestId(PAGE, 'btn', 'assign_confirm')}>
              {isPending ? 'Memproses…' : 'Assign'}
            </Button>
          </div>
        </form>
      ) : null}
    </Modal>
  );
}
