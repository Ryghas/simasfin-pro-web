'use client';

import {useEffect, useRef, type ReactNode} from 'react';

import {WarnIcon} from '@/components/ui/icons';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  onCancel: () => void;
  /** Tombol konfirmasi bisa berupa submit form (mis. server action). */
  confirmButton?: (props: {className: string; label: string}) => ReactNode;
  onConfirm?: () => void;
  testId?: string;
}

/** Dialog konfirmasi bergaya prototipe (.ov + .md.cf). */
export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  onCancel,
  confirmButton,
  onConfirm,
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
          <button
            ref={cancelRef}
            type="button"
            className="btn btn-n"
            onClick={onCancel}>
            Batal
          </button>
          {confirmButton ? (
            confirmButton({className: 'btn btn-p', label: confirmLabel})
          ) : (
            <button type="button" className="btn btn-p" onClick={onConfirm}>
              {confirmLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
