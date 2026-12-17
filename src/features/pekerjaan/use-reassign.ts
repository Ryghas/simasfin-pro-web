'use client';

import {useState, useTransition} from 'react';

import {useToast} from '@/lib/use-toast';

import {reassignCase} from './actions';
import type {ReassignTab} from './view-model';

/** VIEWMODEL client Reassign: dialog pindah marketing/surveyor + validasi alasan. */
export function useReassign(kind: ReassignTab) {
  const [targetId, setTargetId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const toast = useToast();

  return {
    targetId,
    error,
    isPending,
    toast: toast.message,
    open: (id: string) => {
      setError(null);
      setTargetId(id);
    },
    close: () => setTargetId(null),
    submit: (to: string, note: string) => {
      if (!targetId) {
        return;
      }
      if (!note.trim()) {
        setError('Tulis alasan pemindahan.');
        return;
      }
      setError(null);
      startTransition(async () => {
        const result = await reassignCase({id: targetId, kind, to, note});
        if (!result.ok) {
          setError(result.error);
          return;
        }
        setTargetId(null);
        toast.show(result.message);
      });
    },
  };
}
