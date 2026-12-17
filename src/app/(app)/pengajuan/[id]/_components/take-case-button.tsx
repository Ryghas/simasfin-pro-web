'use client';

import {ConfirmDialog} from '@/components/molecules/confirm-dialog';
import {Button} from '@/components/atoms/button';
import {Toast} from '@/components/atoms/toast';
import {useTakeCase} from '@/features/pekerjaan/use-take-case';
import {buildTestId} from '@/lib/test-id';

/**
 * Tombol "Ambil kasus" di workspace (CA, kasus teratas Antrian CA).
 * Tetap terpasang walau tombolnya sudah tidak tampil: setelah kasus diambil,
 * server tidak lagi mengirim canTake, dan toast hasilnya harus tetap terlihat.
 */
export function TakeCaseButton({
  id,
  name,
  canTake,
}: {
  id: string;
  name: string;
  canTake: boolean;
}) {
  const vm = useTakeCase();
  return (
    <>
      {canTake ? (
        <Button
          size="sm"
          onClick={() => vm.askTake(id)}
          data-testid={buildTestId('case', 'btn', 'take')}>
          Ambil kasus
        </Button>
      ) : null}
      <ConfirmDialog
        open={vm.pendingId !== null}
        title="Ambil kasus ini?"
        confirmLabel="Ambil kasus"
        isPending={vm.isPending}
        onCancel={vm.cancelTake}
        onConfirm={vm.confirmTake}
        confirmTestId={buildTestId('case', 'btn', 'confirm_take')}>
        <b>
          {id} · {name}
        </b>{' '}
        masuk Worklist Anda dan SLA CA Staff mulai dihitung atas nama Anda.
      </ConfirmDialog>
      {vm.toast ? (
        <Toast
          message={vm.toast}
          testId={buildTestId('case', 'alert', 'take')}
        />
      ) : null}
    </>
  );
}
