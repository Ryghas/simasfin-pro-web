import {isNil} from '@/lib/nullish';
import {z} from 'zod';

import {startOfDayWib, startOfMonthWib} from '@/lib/format';

export const PERIOD_OPTIONS = [
  ['today', 'Hari ini'],
  ['7d', '7 hari terakhir'],
  ['30d', '30 hari terakhir'],
  ['month', 'Bulan ini'],
  ['custom', 'Rentang tanggal'],
] as const;

export const PeriodKeySchema = z.enum([
  'today',
  '7d',
  '30d',
  'month',
  'custom',
]);
export type PeriodKey = z.infer<typeof PeriodKeySchema>;

const IsoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const PeriodParamsSchema = z.object({
  periode: PeriodKeySchema.catch('7d'),
  dari: IsoDateSchema.optional().catch(undefined),
  sampai: IsoDateSchema.optional().catch(undefined),
});
export type PeriodParams = z.infer<typeof PeriodParamsSchema>;

export type Range = readonly [from: number, to: number];

const DAY = 86_400_000;

/** "2026-10-20" → awal hari WIB (epoch ms). */
const wibDate = (iso: string, endOfDay = false) =>
  Date.parse(`${iso}T${endOfDay ? '23:59:00' : '00:00:00'}+07:00`);

/** Rentang periode terpilih, berakhir di `now` (kecuali rentang tanggal). */
export function periodRange(params: PeriodParams, now: number): Range {
  switch (params.periode) {
    case 'today':
      return [startOfDayWib(now), now];
    case '30d':
      return [now - 30 * DAY, now];
    case 'month':
      return [startOfMonthWib(now), now];
    case 'custom':
      return [
        params.dari ? wibDate(params.dari) : now - 7 * DAY,
        params.sampai ? wibDate(params.sampai, true) : now,
      ];
    case '7d':
      return [now - 7 * DAY, now];
  }
}

/** Periode sebelumnya dengan panjang sama, untuk tren. */
export const previousRange = ([from, to]: Range): Range => [
  from - (to - from),
  from,
];

export const inRange = (time: number | null | undefined, [from, to]: Range) =>
  !isNil(time) && time >= from && time <= to;
