'use client';

import {useId, type ReactNode} from 'react';

import {Button} from '@/components/atoms/button';
import {WarnIcon} from '@/components/atoms/icons';

import {Modal} from './modal';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm?: () => void;
  /** Konfirmasi lewat submit form ke server action (mis. logout). */
  confirmFormAction?: (formData: FormData) => void | Promise<void>;
  isPending?: boolean;
  confirmTestId?: string;
  testId?: string;
}

/** Dialog konfirmasi bergaya prototipe (.md.cf). Fokus awal di tombol Batal. */
export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  onCancel,
  onConfirm,
  confirmFormAction,
  isPending = false,
  confirmTestId,
  testId,
}: ConfirmDialogProps) {
  const titleId = useId();
  return (
    <Modal
      open={open}
      onClose={onCancel}
      labelledBy={titleId}
      variant="cf"
      testId={testId}>
      <div className="bigic warn">
        <WarnIcon size={30} />
      </div>
      <div className="big" id={titleId}>
        {title}
      </div>
      <div>{children}</div>
      <div className="ft" style={{justifyContent: 'center'}}>
        <Button variant="neutral" onClick={onCancel} data-autofocus>
          Batal
        </Button>
        {confirmFormAction ? (
          <form action={confirmFormAction}>
            <Button type="submit" data-testid={confirmTestId}>
              {confirmLabel}
            </Button>
          </form>
        ) : (
          <Button
            onClick={onConfirm}
            disabled={isPending}
            data-testid={confirmTestId}>
            {isPending ? 'Memproses…' : confirmLabel}
          </Button>
        )}
      </div>
    </Modal>
  );
}
