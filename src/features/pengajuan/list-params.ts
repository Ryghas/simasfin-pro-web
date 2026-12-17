import {z} from 'zod';

import {isReturnedHere, slaOf} from './case-logic';
import type {Case} from './schema';
import {STAGE_KEYS, STAGES} from './stages';

/** Nilai filter "kosong" dari URL ("" atau tidak ada) dianggap tidak difilter. */
const optional = <T extends z.ZodType>(schema: T) =>
  z
    .preprocess(
      (value) => (value === '' ? undefined : value),
      schema.optional(),
    )
    .catch(undefined);

/**
 * Filter standar daftar kasus, dibaca dari URL supaya bisa dibagikan dan
 * dihitung di server. Nilai yang tidak valid diabaikan, bukan error.
 */
export const CaseFilterSchema = z.object({
  q: optional(z.string().trim().max(80)),
  produk: optional(z.enum(['Mobil', 'Motor'])),
  tahap: optional(z.enum(STAGE_KEYS)),
  sla: optional(z.enum(['over', 'near', 'ok'])),
  rac: optional(z.enum(['deviasi', 'normal'])),
  cabang: optional(z.string().max(80)),
  kembali: optional(z.enum(['y', 'n'])),
});
export type CaseFilter = z.infer<typeof CaseFilterSchema>;

export const PAGE_SIZES = [10, 20, 50, 0] as const;

export const PageParamsSchema = z.object({
  hal: z.coerce.number().int().min(1).catch(1),
  baris: z.coerce
    .number()
    .refine((n) => (PAGE_SIZES as readonly number[]).includes(n))
    .catch(10),
});
export type PageParams = z.infer<typeof PageParamsSchema>;

type SearchParams = Record<string, string | string[] | undefined>;

/** Ambil nilai tunggal dari searchParams Next (bisa string[] bila diulang). */
export function single(params: SearchParams) {
  return Object.fromEntries(
    Object.entries(params).map(([key, value]) => [
      key,
      Array.isArray(value) ? value[0] : value,
    ]),
  );
}

export function matchesQuery(c: Case, q: string | undefined) {
  if (!q) {
    return true;
  }
  const needle = q.toLowerCase();
  return (
    c.id.toLowerCase().includes(needle) || c.name.toLowerCase().includes(needle)
  );
}

export function applyCaseFilter(cases: Case[], f: CaseFilter, now: number) {
  return cases.filter(
    (c) =>
      matchesQuery(c, f.q) &&
      (!f.produk || c.prod === f.produk) &&
      (!f.tahap || c.stage === f.tahap) &&
      (!f.sla || slaOf(c, now)?.state === f.sla) &&
      (!f.rac || (f.rac === 'deviasi' ? c.dev : !c.dev)) &&
      (!f.cabang || c.branch === f.cabang) &&
      (!f.kembali || (f.kembali === 'y') === isReturnedHere(c)),
  );
}

export interface FilterOption {
  value: string;
  label: string;
}

const uniqueSorted = (values: string[]) => [...new Set(values)].sort();

/** Opsi filter yang muncul hanya dari data yang ada (tahap & cabang). */
export function caseFilterOptions(cases: Case[]) {
  return {
    stages: [...new Set(cases.map((c) => c.stage))].map((stage) => ({
      value: stage,
      label: STAGES[stage].label,
    })),
    branches: uniqueSorted(cases.map((c) => c.branch)).map((branch) => ({
      value: branch,
      label: branch,
    })),
  };
}

export interface Page<T> {
  rows: T[];
  total: number;
  page: number;
  pages: number;
  per: number;
}

/** Potong baris per halaman; halaman di luar jangkauan dijepit ke terakhir. */
export function paginate<T>(rows: T[], {hal, baris}: PageParams): Page<T> {
  if (!baris) {
    return {rows, total: rows.length, page: 1, pages: 1, per: 0};
  }
  const pages = Math.max(1, Math.ceil(rows.length / baris));
  const page = Math.min(hal, pages);
  return {
    rows: rows.slice((page - 1) * baris, page * baris),
    total: rows.length,
    page,
    pages,
    per: baris,
  };
}
