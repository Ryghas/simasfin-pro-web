'use client';

import {useEffect, useRef, type ReactNode} from 'react';

import {Button} from '@/components/ui/button';
import {WarnIcon} from '@/components/ui/icons';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm?: () => void;
  /** Konfirmasi lewat submit form ke server action (mis. logout). */
  confirmFormAction?: (formData: FormData) => void | Promise<void>;
  confirmTestId?: string;
  testId?: string;
}

/** Dialog konfirmasi bergaya prototipe (.ov + .md.cf). */
export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  onCancel,
  onConfirm,
  confirmFormAction,
  confirmTestId,
  testId,
}: ConfirmDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    const previous = document.activeElement as HTMLElement | null;
    cancelRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCancel();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      previous?.focus();
    };
  }, [open, onCancel]);

  if (!open) {
    return null;
  }

  return (
    <div
      className="ov"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onCancel();
        }
      }}>
      <div
        className="md cf"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        data-testid={testId}>
        <div className="bigic warn">
          <WarnIcon size={30} />
        </div>
        <div className="big" id="confirm-title">
          {title}
        </div>
        <div>{children}</div>
        <div className="ft" style={{justifyContent: 'center'}}>
          <Button ref={cancelRef} variant="neutral" onClick={onCancel}>
            Batal
          </Button>
          {confirmFormAction ? (
            <form action={confirmFormAction}>
              <Button type="submit" data-testid={confirmTestId}>
                {confirmLabel}
              </Button>
            </form>
          ) : (
            <Button onClick={onConfirm} data-testid={confirmTestId}>
              {confirmLabel}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
