import {z} from 'zod';

import {findDemoUserByKey} from '@/features/auth/demo-users';
import {ROLE_LABEL, type Role, type SessionUser} from '@/features/auth/schema';
import {
  bySlaUrgency,
  inScope,
  isActive,
  slaOf,
} from '@/features/pengajuan/case-logic';
import {
  caseRowVM,
  statusVM,
  type CaseRowVM,
  type SlaVM,
  type StatusVM,
} from '@/features/pengajuan/case-view';
import {
  applyCaseFilter,
  caseFilterOptions,
  CaseFilterSchema,
  matchesQuery,
  paginate,
  type FilterOption,
  type Page,
  type PageParams,
} from '@/features/pengajuan/list-params';
import type {Case} from '@/features/pengajuan/schema';
import {APPROVAL_CATEGORY_LABEL} from '@/features/pengajuan/stages';
import {formatDateTime} from '@/lib/format';

import {
  activeLoad,
  assignmentNote,
  caStageCases,
  caStatus,
  caUsers,
  MARKETING,
  myLastDecision,
  myWork,
  REASSIGNABLE_STAGES,
  surveyorOf,
  SURVEYORS,
  surveyTask,
} from './work-logic';

/**
 * VIEW MODEL layar Pekerjaan Saya. Fungsi murni: data + parameter URL masuk,
 * bentuk siap tampil keluar. Dipanggil dari queries.ts (server).
 */

type Params = Record<string, string | undefined>;

interface ListMeta {
  /** Jumlah sebelum filter (untuk "n dari m data"). */
  all: number;
  page: Omit<Page<unknown>, 'rows'>;
}

const pageMeta = <T>({rows: _rows, ...meta}: Page<T>) => meta;

const productLabel = (c: Case) => c.prodType.replace('SIMFAST ', '');

export const yesNoOptions = (yes: string): FilterOption[] => [
  {value: 'y', label: yes},
  {value: 'n', label: 'Tidak'},
];

// ---------- Worklist ----------

export interface WorklistVM extends ListMeta {
  subtitle: string;
  rows: CaseRowVM[];
  stageOptions: FilterOption[];
  branchOptions: FilterOption[];
  /** Antrian CA yang menunggu, hanya untuk peran CA (tombol & empty state). */
  queueCount: number | null;
}

export function buildWorklist(
  cases: Case[],
  now: number,
  user: Pick<SessionUser, 'key' | 'role'>,
  params: Params,
  pageParams: PageParams,
): WorklistVM {
  const all = myWork(cases, user.key).sort(bySlaUrgency(now));
  const filtered = applyCaseFilter(all, CaseFilterSchema.parse(params), now);
  const page = paginate(filtered, pageParams);
  const options = caseFilterOptions(all);
  const isCa = user.role === 'CA';
  return {
    subtitle: `Kasus yang sedang Anda pegang sebagai ${ROLE_LABEL[user.role]}. ${
      isCa
        ? 'Kasus diambil dari Antrian (FIFO) atau diassign CA Sec. Head.'
        : 'Kasus masuk otomatis begitu sampai di tahap Anda.'
    } Kasus yang dikembalikan diberi tanda ↩. Diurutkan dari yang paling mendesak.`,
    rows: page.rows.map((c) => caseRowVM(c, now)),
    stageOptions: options.stages,
    branchOptions: options.branches,
    queueCount: isCa
      ? caStageCases(cases).filter((c) => !c.owner).length
      : null,
    all: all.length,
    page: pageMeta(page),
  };
}

// ---------- Antrian CA (FIFO) ----------

export interface QueueRowVM {
  id: string;
  name: string;
  /** Nomor urut FIFO di seluruh antrian (bukan hasil filter). */
  position: number;
  isNext: boolean;
  previousCa: string | null;
  returnedFrom: string | null;
  returnTitle: string | null;
  inAt: string;
  sla: SlaVM | null;
  product: string;
  packageLabel: string;
  branch: string;
  principal: string;
  deviation: boolean;
}

export interface QueueVM {
  rows: QueueRowVM[];
  total: number;
  overSla: number;
  branchOptions: FilterOption[];
  /** Kasus pertama yang boleh diambil (FIFO). */
  nextId: string | null;
}

export function buildQueue(
  cases: Case[],
  now: number,
  params: Params,
): QueueVM {
  const queue = caStageCases(cases).filter((c) => !c.owner);
  const filter = {...CaseFilterSchema.parse(params), tahap: undefined};
  const visible = new Set(applyCaseFilter(queue, filter, now).map((c) => c.id));
  return {
    rows: queue.flatMap((c, index) => {
      if (!visible.has(c.id)) {
        return [];
      }
      const row = caseRowVM(c, now);
      return [
        {
          id: c.id,
          name: c.name,
          position: index + 1,
          isNext: index === 0,
          previousCa: c.analyst
            ? (findDemoUserByKey(c.analyst)?.name ?? null)
            : null,
          returnedFrom: row.returnedFrom,
          returnTitle: row.returnTitle,
          inAt: row.inAt,
          sla: row.sla,
          product: row.product,
          packageLabel: `${c.paket} · ${APPROVAL_CATEGORY_LABEL[c.appCat ?? 'NORMAL']}`,
          branch: c.branch,
          principal: row.principal,
          deviation: c.dev,
        },
      ];
    }),
    total: queue.length,
    overSla: queue.filter((c) => slaOf(c, now)?.state === 'over').length,
    branchOptions: caseFilterOptions(queue).branches,
    nextId: queue[0]?.id ?? null,
  };
}

// ---------- Assign ke CA (CA Sec. Head) ----------

export const ASSIGN_GROUPS = ['semua', 'antrian', 'diambil'] as const;
export type AssignGroup = (typeof ASSIGN_GROUPS)[number];

export const AssignParamsSchema = z.object({
  grup: z.enum(ASSIGN_GROUPS).catch('semua'),
  q: CaseFilterSchema.shape.q,
  produk: CaseFilterSchema.shape.produk,
  ca: z.string().max(20).optional().catch(undefined),
});

export interface CaOptionVM {
  key: string;
  name: string;
  /** Kasus aktif total (semua tahap) yang sedang dipegang. */
  activeLoad: number;
  /** Kasus di tahap CA yang sedang dipegang. */
  inCa: number;
}

export interface AssignRowVM {
  id: string;
  name: string;
  returnedFrom: string | null;
  returnTitle: string | null;
  inAt: string;
  sla: SlaVM | null;
  ownerKey: string | null;
  ownerName: string | null;
  /** Cara diambil + waktu, mis. "diambil sendiri oleh Dimas · 20 Okt 09.00". */
  ownerNote: string;
  caStatus: string;
  product: string;
  branch: string;
  principal: string;
  deviation: boolean;
}

export interface AssignVM extends ListMeta {
  group: AssignGroup;
  groupCounts: Record<AssignGroup, number>;
  caFilter: string | null;
  cas: CaOptionVM[];
  rows: AssignRowVM[];
  overSla: number;
  /** id semua baris hasil filter (untuk "Pilih semua"). */
  filteredIds: string[];
}

export function buildAssign(
  cases: Case[],
  now: number,
  params: Params,
  pageParams: PageParams,
): AssignVM {
  const p = AssignParamsSchema.parse(params);
  const all = caStageCases(cases);
  const inQueue = (c: Case) => !c.owner;
  const cas = caUsers().map((u) => ({
    key: u.key,
    name: u.name,
    activeLoad: activeLoad(cases, u.key),
    inCa: all.filter((c) => c.owner === u.key).length,
  }));
  const caFilter = cas.some((u) => u.key === p.ca) ? (p.ca ?? null) : null;
  const filtered = all.filter(
    (c) =>
      (p.grup === 'semua' ||
        (p.grup === 'antrian' ? inQueue(c) : !inQueue(c))) &&
      matchesQuery(c, p.q) &&
      (!p.produk || c.prod === p.produk) &&
      (!caFilter || c.owner === caFilter),
  );
  const page = paginate(filtered, pageParams);
  return {
    group: p.grup,
    groupCounts: {
      semua: all.length,
      antrian: all.filter(inQueue).length,
      diambil: all.filter((c) => !inQueue(c)).length,
    },
    caFilter,
    cas,
    rows: page.rows.map((c) => {
      const row = caseRowVM(c, now);
      const owner = c.owner ? findDemoUserByKey(c.owner) : null;
      const when =
        c.asg?.stage === 'CA' ? ` · ${formatDateTime(c.asg.at)}` : '';
      return {
        id: c.id,
        name: c.name,
        returnedFrom: row.returnedFrom,
        returnTitle: row.returnTitle,
        inAt: row.inAt,
        sla: row.sla,
        ownerKey: c.owner,
        ownerName: owner?.name ?? c.owner,
        ownerNote: `${assignmentNote(c)}${when}`,
        caStatus: caStatus(c),
        product: row.product,
        branch: c.branch,
        principal: row.principal,
        deviation: c.dev,
      };
    }),
    overSla: filtered.filter((c) => slaOf(c, now)?.state === 'over').length,
    filteredIds: filtered.map((c) => c.id),
    all: all.length,
    page: pageMeta(page),
  };
}

// ---------- Sudah Diproses ----------

export const DONE_POSITIONS = {
  berjalan: 'Masih berjalan',
  cair: 'Disetujui & cair',
  tolak: 'Ditolak / batal',
} as const;

export const DoneParamsSchema = z.object({
  q: CaseFilterSchema.shape.q,
  produk: CaseFilterSchema.shape.produk,
  keputusan: z.string().max(60).optional().catch(undefined),
  posisi: z
    .enum(Object.keys(DONE_POSITIONS) as [keyof typeof DONE_POSITIONS])
    .optional()
    .catch(undefined),
});

export interface DoneRowVM {
  id: string;
  name: string;
  product: string;
  decision: string;
  decidedAt: string;
  position: string;
  status: StatusVM;
  updatedAt: string;
}

export interface DoneVM extends ListMeta {
  rows: DoneRowVM[];
  decisionOptions: FilterOption[];
}

function positionOf(c: Case): keyof typeof DONE_POSITIONS {
  if (isActive(c)) {
    return 'berjalan';
  }
  return c.stage === 'DONE' ? 'cair' : 'tolak';
}

export function buildDone(
  cases: Case[],
  user: Pick<SessionUser, 'key' | 'name'>,
  params: Params,
  pageParams: PageParams,
): DoneVM {
  const p = DoneParamsSchema.parse(params);
  const all = cases
    .filter((c) => c.handled[user.key] && c.owner !== user.key)
    .sort((a, b) => b.upd - a.upd);
  const withDecision = all.map((c) => ({
    c,
    mine: myLastDecision(c, user.name),
  }));
  const filtered = withDecision.filter(
    ({c, mine}) =>
      matchesQuery(c, p.q) &&
      (!p.produk || c.prod === p.produk) &&
      (!p.keputusan || mine?.res === p.keputusan) &&
      (!p.posisi || positionOf(c) === p.posisi),
  );
  const page = paginate(filtered, pageParams);
  const decisions = [
    ...new Set(withDecision.flatMap(({mine}) => (mine ? [mine.res] : []))),
  ];
  return {
    rows: page.rows.map(({c, mine}) => ({
      id: c.id,
      name: c.name,
      product: productLabel(c),
      decision: mine?.res ?? '–',
      decidedAt: mine ? formatDateTime(mine.t) : '',
      position: c.pos,
      status: statusVM(c),
      updatedAt: formatDateTime(c.upd),
    })),
    decisionOptions: decisions.map((d) => ({value: d, label: d})),
    all: all.length,
    page: pageMeta(page),
  };
}

// ---------- Reassign (BM / Korwil) ----------

export const REASSIGN_TABS = ['marketing', 'surveyor'] as const;
export type ReassignTab = (typeof REASSIGN_TABS)[number];

export interface ReassignRowVM {
  id: string;
  name: string;
  createdAt: string;
  role: string;
  current: string;
  /** Pilihan pengganti (tanpa pemegang sekarang). */
  candidates: string[];
  survey: {scheduledAt: string; taskAt: string; overdue: boolean} | null;
}

export interface ReassignVM {
  tab: ReassignTab;
  rows: ReassignRowVM[];
}

export function buildReassign(
  cases: Case[],
  now: number,
  userKey: string,
  tab: ReassignTab,
): ReassignVM {
  const list = cases
    .filter((c) => inScope(c, userKey) && REASSIGNABLE_STAGES.includes(c.stage))
    .sort((a, b) => a.created - b.created);
  return {
    tab,
    rows: list.map((c) => {
      const current = tab === 'marketing' ? c.cmo : surveyorOf(c);
      const pool: readonly string[] =
        tab === 'marketing' ? MARKETING : SURVEYORS;
      const survey = surveyTask(c, now);
      return {
        id: c.id,
        name: c.name,
        createdAt: formatDateTime(c.created),
        role:
          tab === 'surveyor'
            ? 'Surveyor'
            : c.sub === 'CMO'
              ? 'CMO'
              : 'Marketing showroom',
        current,
        candidates: pool.filter((n) => n !== current),
        survey:
          tab === 'surveyor'
            ? {
                scheduledAt: formatDateTime(survey.scheduledAt),
                taskAt: formatDateTime(survey.taskAt),
                overdue: survey.overdue,
              }
            : null,
      };
    }),
  };
}

// ---------- Hitungan sidebar ----------

export interface WorkCounts {
  worklist: number;
  queue: number;
}

export function buildWorkCounts(
  cases: Case[],
  user: {key: string; role: Role},
): WorkCounts {
  return {
    worklist: myWork(cases, user.key).length,
    queue:
      user.role === 'CA' || user.role === 'CASH'
        ? caStageCases(cases).filter((c) => !c.owner).length
        : 0,
  };
}
