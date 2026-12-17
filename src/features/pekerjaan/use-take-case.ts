'use client';

import {useState, useTransition} from 'react';

import {useToast} from '@/lib/use-toast';

import {takeCase} from './actions';

/** VIEWMODEL client Antrian CA: konfirmasi ambil kasus lalu panggil server action. */
export function useTakeCase() {
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const toast = useToast();

  return {
    pendingId,
    isPending,
    toast: toast.message,
    askTake: setPendingId,
    cancelTake: () => setPendingId(null),
    confirmTake: () => {
      const id = pendingId;
      if (!id) {
        return;
      }
      startTransition(async () => {
        const result = await takeCase({id});
        setPendingId(null);
        // Gagal pun wajib terlihat: kasus bisa sudah diambil CA lain.
        toast.show(result.ok ? result.message : result.error);
      });
    },
  };
}
