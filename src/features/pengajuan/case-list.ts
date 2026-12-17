import {z} from 'zod';

import {findDemoUserByKey} from '@/features/auth/demo-users';
import {formatDate, formatRupiah, startOfDayWib} from '@/lib/format';

import {inScope, isActive} from './case-logic';
import {caseRowVM, statusVM, type StatusVM} from './case-view';
import {
  CaseFilterSchema,
  matchesQuery,
  paginate,
  type FilterOption,
  type Page,
  type PageParams,
} from './list-params';
import type {Case} from './schema';
import {ACTIVE_STAGE_ORDER, STAGES, STAGE_KEYS} from './stages';

/** VIEW MODEL Semua Pengajuan: satu daftar untuk semua pengajuan dalam cakupan. */

export const CASE_GROUPS = {
  semua: 'Semua',
  berjalan: 'Sedang berjalan',
  cair: 'Disetujui & cair',
  tolak: 'Ditolak / batal',
} as const;
export type CaseGroup = keyof typeof CASE_GROUPS;

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .optional()
  .catch(undefined);

export const CaseListParamsSchema = z.object({
  grup: z.enum(Object.keys(CASE_GROUPS) as [CaseGroup]).catch('semua'),
  q: CaseFilterSchema.shape.q,
  produk: z.string().max(40).optional().catch(undefined),
  cabang: CaseFilterSchema.shape.cabang,
  tahap: z.enum(STAGE_KEYS).optional().catch(undefined),
  wilayah: z.string().max(40).optional().catch(undefined),
  sumber: z.enum(['SHOWROOM', 'CMO']).optional().catch(undefined),
  dari: isoDate,
  sampai: isoDate,
});

export function inGroup(c: Case, group: CaseGroup) {
  switch (group) {
    case 'berjalan':
      return isActive(c);
    case 'cair':
      return c.stage === 'DONE';
    case 'tolak':
      return c.stage === 'REJ' || c.stage === 'CANCEL';
    default:
      return true;
  }
}

export interface CaseListRowVM {
  id: string;
  name: string;
  nik: string;
  submittedAt: string;
  status: StatusVM;
  position: string;
  returnedFrom: string | null;
  returnTitle: string | null;
  holder: string;
  product: string;
  tx: string;
  branch: string;
  region: string;
  principal: string;
}

export interface CaseListVM {
  group: CaseGroup;
  groupCounts: Record<CaseGroup, number>;
  rows: CaseListRowVM[];
  page: Omit<Page<unknown>, 'rows'>;
  options: {
    products: FilterOption[];
    branches: FilterOption[];
    stages: FilterOption[];
    regions: FilterOption[];
  };
  range: {from: string; to: string};
}

const unique = (values: string[]) => [...new Set(values)].sort();
const asOptions = (values: string[]): FilterOption[] =>
  values.map((value) => ({value, label: value}));

/** Siapa / apa yang memegang kasus sekarang. */
export function holderOf(c: Case) {
  if (c.owner) {
    return findDemoUserByKey(c.owner)?.name ?? c.owner;
  }
  const stage = STAGES[c.stage];
  if (stage.workbasket) {
    return stage.workbasket;
  }
  return stage.system ? 'Sistem' : '–';
}

export function buildCaseList(
  cases: Case[],
  now: number,
  userKey: string,
  params: Record<string, string | undefined>,
  pageParams: PageParams,
): CaseListVM {
  const p = CaseListParamsSchema.parse(params);
  const scoped = cases.filter((c) => inScope(c, userKey));
  const fromAt = p.dari
    ? startOfDayWib(Date.parse(`${p.dari}T12:00:00+07:00`))
    : null;
  const toAt = p.sampai
    ? startOfDayWib(Date.parse(`${p.sampai}T12:00:00+07:00`)) + 86_400_000 - 1
    : null;
  const filtered = scoped
    .filter(
      (c) =>
        inGroup(c, p.grup) &&
        matchesQuery(c, p.q) &&
        (!p.produk || c.prodType === p.produk) &&
        (!p.cabang || c.branch === p.cabang) &&
        (!p.tahap || c.stage === p.tahap) &&
        (!p.wilayah || c.region === p.wilayah) &&
        (!p.sumber || c.sub === p.sumber) &&
        (fromAt === null || c.created >= fromAt) &&
        (toAt === null || c.created <= toAt),
    )
    .sort((a, b) => b.created - a.created);
  const {rows, ...page} = paginate(filtered, pageParams);
  return {
    group: p.grup,
    groupCounts: {
      semua: scoped.length,
      berjalan: scoped.filter((c) => inGroup(c, 'berjalan')).length,
      cair: scoped.filter((c) => inGroup(c, 'cair')).length,
      tolak: scoped.filter((c) => inGroup(c, 'tolak')).length,
    },
    rows: rows.map((c) => {
      const base = caseRowVM(c, now);
      return {
        id: c.id,
        name: c.name,
        nik: c.nik,
        submittedAt: formatDate(c.created),
        status: statusVM(c),
        position:
          c.stage === 'REJ' && c.rejBy ? `${c.pos} · ${c.rejBy}` : c.pos,
        returnedFrom: base.returnedFrom,
        returnTitle: base.returnTitle,
        holder: holderOf(c),
        product: base.product,
        tx: c.tx,
        branch: c.branch,
        region: c.region,
        principal: formatRupiah(c.ph),
      };
    }),
    page,
    options: {
      products: asOptions(unique(scoped.map((c) => c.prodType))),
      branches: asOptions(unique(scoped.map((c) => c.branch))),
      stages: ACTIVE_STAGE_ORDER.map((stage) => ({
        value: stage,
        label: STAGES[stage].label,
      })),
      regions: asOptions(unique(scoped.map((c) => c.region))),
    },
    range: {from: p.dari ?? '', to: p.sampai ?? ''},
  };
}
