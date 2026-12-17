'use client';

import {useEffect, useRef, type ReactNode} from 'react';

import {cx} from '@/lib/class-names';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  /** id elemen judul, untuk aria-labelledby. */
  labelledBy: string;
  /** Varian prototipe: "cf" (konfirmasi, rata tengah) atau "w" (lebar). */
  variant?: 'cf' | 'w';
  testId?: string;
  children: ReactNode;
}

/**
 * Dasar dialog bergaya prototipe (.ov + .md): Escape dan klik latar menutup,
 * fokus pindah ke elemen pertama yang bisa difokus lalu kembali saat ditutup.
 */
export function Modal({
  open,
  onClose,
  labelledBy,
  variant,
  testId,
  children,
}: ModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    const previous = document.activeElement as HTMLElement | null;
    dialogRef.current
      ?.querySelector<HTMLElement>(
        '[data-autofocus], input, select, textarea, button',
      )
      ?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      previous?.focus();
    };
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  return (
    <div
      className="ov"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}>
      <div
        ref={dialogRef}
        className={cx('md', variant)}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        data-testid={testId}>
        {children}
      </div>
    </div>
  );
}
