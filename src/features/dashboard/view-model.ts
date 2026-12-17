import {isNil} from '@/lib/nullish';
import type {SessionUser} from '@/features/auth/schema';
import {DEMO_USERS} from '@/features/auth/demo-users';
import {can} from '@/features/auth/access';
import {
  bySlaUrgency,
  canAppeal,
  caQueue,
  inScope,
  isActive,
  isReturnedHere,
  isReturnResult,
  returnSource,
  slaOf,
} from '@/features/pengajuan/case-logic';
import {
  caseHref,
  caseRowVM,
  slaVM,
  type CaseRowVM,
  type SlaVM,
} from '@/features/pengajuan/case-view';
import type {Case} from '@/features/pengajuan/schema';
import {
  ACTIVE_STAGE_ORDER,
  APPROVAL_CATEGORY_LABEL,
  RETURN_LABEL,
  STAGES,
} from '@/features/pengajuan/stages';
import {
  formatDate,
  formatDateTime,
  formatDuration,
  formatPercent,
  formatRupiah,
} from '@/lib/format';

import {inRange, previousRange, type Range} from './period';
import {
  decisionRows,
  decisionStats,
  KPI_TARGETS,
  tierOf,
  type Tier,
} from './stats';

/* ------------------------------------------------------------------ */
/* Tipe view model (serializable, dikirim ke View apa adanya)          */
/* ------------------------------------------------------------------ */

export interface KpiTileVM {
  id: string;
  label: string;
  value: string;
  definition: string;
  sub?: string;
  target?: {met: boolean; text: string};
  trend?: {text: string; good: boolean} | {same: true};
  alert?: boolean;
  href?: string;
}

export interface AlertVM {
  kind: 'bad' | 'warn' | 'ret' | 'info';
  caseId: string | null;
  caseName: string | null;
  text: string;
  href: string;
}

export interface BarVM {
  key: string;
  label: string;
  href?: string;
  total: number;
  /** Segmen berurutan: hijau, kuning, oranye (atau warna bebas). */
  segments: {value: number; tone: 's1' | 's2' | 's3' | 'blue' | 'near'}[];
  overCount?: number;
  ariaLabel?: string;
}

export interface OldestRowVM {
  id: string;
  name: string;
  stage: string;
  holder: string;
  sla: SlaVM | null;
}

export interface TeamRowVM {
  key: string;
  name: string;
  onLeave: boolean;
  worklist: number;
  over: number;
  decided: number;
  sla: string;
  slaBelowTarget: boolean;
  rfu: string;
  rfuAboveTarget: boolean;
}

interface DashboardBase {
  subtitle: string;
  current: KpiTileVM[];
  period: KpiTileVM[];
  definitions: [string, string][];
}

export type {CaseRowVM, SlaVM};

export interface PersonalDashboard extends DashboardBase {
  tier: 'T1' | 'T2';
  alerts: AlertVM[];
  worklist: {rows: CaseRowVM[]; total: number};
  results: BarVM[];
  team: {rows: TeamRowVM[]; queue: number} | null;
  pipeline: {
    scope: string;
    active: number;
    extra: string | null;
    bars: BarVM[];
  } | null;
}

export interface ManagementDashboard extends DashboardBase {
  tier: 'T3';
  myWorklist: {total: number; over: number} | null;
  alerts: AlertVM[] | null;
  stages: BarVM[];
  oldest: OldestRowVM[];
  source: {
    caption: string;
    submission: BarVM[];
    approval: BarVM[];
  };
}

export type DashboardVM = PersonalDashboard | ManagementDashboard;

/* ------------------------------------------------------------------ */
/* Helper format                                                       */
/* ------------------------------------------------------------------ */

const fmtInt = (v: number) => String(Math.round(v));
const fmtNum = (v: number) => (Math.round(v * 10) / 10).toLocaleString('id-ID');

interface TileInput {
  id: string;
  label: string;
  value: number | null;
  format: (v: number) => string;
  definition: string;
  sub?: string;
  previous?: number | null;
  target?: number;
  compare?: '>=' | '<=';
  alert?: boolean;
  href?: string;
}

/** Sama dengan kTile prototipe: target ✓/✕ dan tren vs periode lalu. */
function tile(input: TileInput): KpiTileVM {
  const {value, previous, target, compare = '>=', format} = input;
  const met =
    isNil(target) || isNil(value)
      ? null
      : compare === '<='
        ? value <= target + 1e-9
        : value >= target - 1e-9;
  let trend: KpiTileVM['trend'];
  if (!isNil(previous) && !isNil(value)) {
    const delta = value - previous;
    trend =
      Math.abs(delta) < 1e-9
        ? {same: true}
        : {
            text: `${delta > 0 ? '▲' : '▼'} ${format(Math.abs(delta))}`,
            good: compare === '<=' ? delta < 0 : delta > 0,
          };
  }
  return {
    id: input.id,
    label: input.label,
    value: isNil(value) ? '–' : format(value),
    definition: input.definition,
    sub: isNil(met) ? input.sub : undefined,
    target:
      isNil(met) || isNil(target)
        ? undefined
        : {
            met,
            text: `target ${compare === '<=' ? '≤' : '≥'} ${format(target)}`,
          },
    trend,
    alert: met === false || input.alert,
    href: input.href,
  };
}

/* ------------------------------------------------------------------ */
/* Peringatan "Perlu ditindak"                                         */
/* ------------------------------------------------------------------ */

function alertsFor(user: SessionUser, cases: Case[], now: number): AlertVM[] {
  const out: AlertVM[] = [];
  cases
    .filter((c) => c.owner === user.key && isActive(c))
    .forEach((c) => {
      const sla = slaOf(c, now);
      const base = {caseId: c.id, caseName: c.name, href: caseHref(c.id)};
      if (sla?.state === 'over') {
        out.push({
          ...base,
          kind: 'bad',
          text: `Lewat SLA ${formatDuration(sla.age - sla.limit)} di ${STAGES[c.stage].label}`,
        });
      } else if (sla && sla.left <= 1) {
        out.push({
          ...base,
          kind: 'warn',
          text: `Lewat SLA dalam ${formatDuration(Math.max(sla.left, 0.02))}`,
        });
      }
      if (isReturnedHere(c) && c.ret) {
        out.push({
          ...base,
          kind: 'ret',
          text:
            c.ret.kind === 'RFU_DONE'
              ? 'RFU sudah diperbarui CMO, belum diproses'
              : `${RETURN_LABEL[c.ret.kind] ?? c.ret.kind} dari ${returnSource(c)}${c.ret.note ? `: “${c.ret.note}”` : ''}`,
        });
      }
    });

  if (user.role === 'CASH') {
    const overQueue = caQueue(cases).filter(
      (c) => slaOf(c, now)?.state === 'over',
    );
    if (overQueue.length) {
      out.push({
        kind: 'bad',
        caseId: null,
        caseName: null,
        text: `${overQueue.length} aplikasi di antrian CA lewat SLA dan belum diambil`,
        href: '/pekerjaan/antrian',
      });
    }
    // Peringatan CA yang sedang cuti menyusul bersama menu Cuti & Delegasi.
  }

  if (user.role === 'BM') {
    cases
      .filter((c) => canAppeal(c) && inScope(c, user.key))
      .forEach((c) =>
        out.push({
          kind: 'info',
          caseId: c.id,
          caseName: c.name,
          text: `Ditolak di ${c.rejAt ? STAGES[c.rejAt].label : '–'}, masih bisa diajukan banding`,
          href: caseHref(c.id),
        }),
      );
  }

  const order = {bad: 0, warn: 1, ret: 2, info: 3};
  return out.sort((a, b) => order[a.kind] - order[b.kind]);
}

/* ------------------------------------------------------------------ */
/* Bagian bersama                                                      */
/* ------------------------------------------------------------------ */

function resultBars(rows: {result: string}[]): BarVM[] {
  const counts = new Map<string, number>();
  rows.forEach((row) =>
    counts.set(row.result, (counts.get(row.result) ?? 0) + 1),
  );
  const max = Math.max(1, ...counts.values());
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([result, n]) => ({
      key: result,
      label: result,
      total: n,
      segments: [
        {
          value: (n / max) * 100,
          tone:
            isReturnResult(result) ||
            result === 'REJECT' ||
            result === 'NOT RECOMMENDED'
              ? 's3'
              : 's1',
        },
      ],
    }));
}

function myWorkOf(user: SessionUser, cases: Case[]) {
  return cases.filter((c) => c.owner === user.key && isActive(c));
}

/* ------------------------------------------------------------------ */
/* Builder per tingkat                                                 */
/* ------------------------------------------------------------------ */

interface BuildInput {
  user: SessionUser;
  cases: Case[];
  now: number;
  range: Range;
}

function buildPersonal({
  user,
  cases,
  now,
  range,
}: BuildInput): PersonalDashboard {
  const tier = tierOf(user.role) as 'T1' | 'T2';
  const prev = previousRange(range);
  const mine = (row: {to: string}) => row.to === user.name;
  const cur = decisionStats(decisionRows(cases, range, mine), range);
  const pv = decisionStats(decisionRows(cases, prev, mine), prev);
  const work = myWorkOf(user, cases).sort(bySlaUrgency(now));
  const over = work.filter((c) => slaOf(c, now)?.state === 'over');
  const near = work.filter((c) => slaOf(c, now)?.state === 'near');
  const returned = work.filter(isReturnedHere);

  const current: KpiTileVM[] = [
    tile({
      id: 'worklist',
      label: 'Worklist saya',
      value: work.length,
      format: fmtInt,
      sub:
        tier === 'T1'
          ? 'kasus yang sedang Anda pegang'
          : 'menunggu keputusan Anda',
      definition:
        tier === 'T1'
          ? 'Kasus di tahap CA yang pemegangnya Anda.'
          : 'Kasus yang pemegangnya Anda.',
      href: '/pekerjaan/worklist',
    }),
    tile({
      id: 'over',
      label: 'Lewat SLA',
      value: over.length,
      format: fmtInt,
      alert: over.length > 0,
      sub: `${near.length} mendekati batas`,
      definition:
        tier === 'T1'
          ? 'Kasus di worklist Anda yang lama di tahap CA melebihi SLA.'
          : 'Kasus di worklist Anda yang melewati SLA tahapnya.',
      href: '/pekerjaan/worklist?sla=over',
    }),
    tile({
      id: 'returned',
      label: 'Dikembalikan ke saya',
      value: returned.length,
      format: fmtInt,
      sub:
        tier === 'T1'
          ? 'recheck, RFU selesai, dll.'
          : 'recheck, usul skema, usul batal',
      definition:
        tier === 'T1'
          ? 'Kasus di worklist Anda yang datang karena dikembalikan (ada penanda ↩).'
          : 'Kasus di worklist Anda yang datang karena dikembalikan.',
      href: '/pekerjaan/worklist?kembali=y',
    }),
  ];
  if (tier === 'T1') {
    current.push(
      tile({
        id: 'queue',
        label: 'Antrian CA',
        value: caQueue(cases).length,
        format: fmtInt,
        sub: 'menunggu diambil (FIFO)',
        definition: 'Aplikasi di tahap CA yang belum diambil siapa pun.',
        href: '/pekerjaan/antrian',
      }),
    );
  }

  const period: KpiTileVM[] =
    tier === 'T1'
      ? [
          tile({
            id: 'per-day',
            label: 'Kasus diputus per hari',
            value: cur.perDay,
            previous: pv.perDay,
            format: fmtNum,
            target: KPI_TARGETS.T1.perDay,
            definition:
              'Jumlah keputusan Anda (Rekomendasi, Tidak Rekomendasi, Reject, RFU, Return BM) di periode ÷ jumlah hari periode.',
            href: '/pekerjaan/sudah-diproses',
          }),
          tile({
            id: 'sla',
            label: 'Keputusan dalam SLA',
            value: cur.sla,
            previous: pv.sla,
            format: formatPercent,
            target: KPI_TARGETS.T1.sla,
            definition:
              'Keputusan Anda di periode yang diambil sebelum batas SLA tahap CA, dihitung dari mulai Anda pegang sampai keputusan.',
          }),
          tile({
            id: 'rfu',
            label: 'Rasio RFU',
            value: cur.rfu,
            previous: pv.rfu,
            format: formatPercent,
            target: KPI_TARGETS.T1.rfuMax,
            compare: '<=',
            definition:
              'Keputusan Request For Update ÷ seluruh keputusan Anda di periode.',
          }),
          tile({
            id: 'avg',
            label: 'Rata-rata waktu memutus',
            value: cur.avgH,
            previous: pv.avgH,
            format: formatDuration,
            compare: '<=',
            sub: `${cur.n} keputusan di periode ini`,
            definition:
              'Rata-rata lama dari kasus Anda pegang sampai Anda memutus.',
          }),
        ]
      : [
          tile({
            id: 'sla',
            label: 'Keputusan dalam SLA',
            value: cur.sla,
            previous: pv.sla,
            format: formatPercent,
            target: KPI_TARGETS.T2.sla,
            definition:
              'Keputusan Anda di periode yang diambil sebelum batas SLA tahap Anda.',
          }),
          tile({
            id: 'avg',
            label: 'Rata-rata waktu memutus',
            value: cur.avgH,
            previous: pv.avgH,
            format: formatDuration,
            target: KPI_TARGETS.T2.avgH,
            compare: '<=',
            definition:
              'Rata-rata lama dari kasus masuk worklist Anda sampai Anda memutus, di periode.',
          }),
          tile({
            id: 'decisions',
            label: 'Keputusan',
            value: cur.n,
            previous: pv.n || null,
            format: fmtInt,
            sub: 'approve, reject, return, dll.',
            definition: 'Jumlah keputusan Anda di periode.',
            href: '/pekerjaan/sudah-diproses',
          }),
        ];

  let team: PersonalDashboard['team'] = null;
  if (user.role === 'CASH') {
    const rows = DEMO_USERS.filter((u) => u.role === 'CA').map((ca) => {
      const stats = decisionStats(
        decisionRows(cases, range, (row) => row.to === ca.name),
        range,
      );
      const wl = cases.filter((c) => c.owner === ca.key && c.stage === 'CA');
      return {
        key: ca.key,
        name: ca.name,
        onLeave: false,
        worklist: wl.length,
        over: wl.filter((c) => slaOf(c, now)?.state === 'over').length,
        decided: stats.n,
        sla: isNil(stats.sla) ? '–' : formatPercent(stats.sla),
        slaBelowTarget: !isNil(stats.sla) && stats.sla < KPI_TARGETS.T1.sla,
        rfu: isNil(stats.rfu) ? '–' : formatPercent(stats.rfu),
        rfuAboveTarget: !isNil(stats.rfu) && stats.rfu > KPI_TARGETS.T1.rfuMax,
      };
    });
    team = {rows, queue: caQueue(cases).length};
  }

  let pipeline: PersonalDashboard['pipeline'] = null;
  if (user.role === 'BM' || user.role === 'KORWIL') {
    const active = cases.filter((c) => isActive(c) && inScope(c, user.key));
    const rows = ACTIVE_STAGE_ORDER.map((stage) => ({
      stage,
      list: active.filter((c) => c.stage === stage),
    })).filter((row) => row.list.length);
    const max = Math.max(1, ...rows.map((row) => row.list.length));
    const pendingCancel =
      user.role === 'BM'
        ? cases.filter(
            (c) => c.stage === 'BM' && c.retBM && c.owner === user.key,
          ).length
        : 0;
    const appealable =
      user.role === 'BM'
        ? cases.filter((c) => canAppeal(c) && inScope(c, user.key)).length
        : 0;
    pipeline = {
      scope: user.scope ?? '',
      active: active.length,
      extra:
        user.role === 'BM'
          ? `${pendingCancel} usul batal menunggu · ${appealable} bisa dibanding`
          : null,
      bars: rows.map(({stage, list}) => {
        const overN = list.filter(
          (c) => slaOf(c, now)?.state === 'over',
        ).length;
        return {
          key: stage,
          label: STAGES[stage].label,
          href: `/pengajuan?tahap=${stage}`,
          total: list.length,
          segments: [
            {value: ((list.length - overN) / max) * 100, tone: 's1'},
            {value: (overN / max) * 100, tone: 's3'},
          ],
        };
      }),
    };
  }

  const {scope} = user;
  return {
    tier,
    subtitle:
      tier === 'T1'
        ? `Kinerja dan pekerjaan pribadi Anda sebagai CA · per ${formatDateTime(now)}`
        : `${user.roleLabel}${scope ? ` · ${scope}` : ''} · per ${formatDateTime(now)}`,
    current,
    period,
    alerts: alertsFor(user, cases, now),
    worklist: {
      rows: work.slice(0, 6).map((c) => caseRowVM(c, now)),
      total: work.length,
    },
    results: resultBars(decisionRows(cases, range, mine)),
    team,
    pipeline,
    definitions:
      tier === 'T1'
        ? [
            [
              'Saat ini',
              'dihitung dari posisi kasus sekarang, tidak ikut periode',
            ],
            [
              'Periode terpilih',
              'dihitung dari keputusan yang terjadi di dalam periode',
            ],
            [
              'Target',
              'diatur Admin Credit Policy di Pengaturan › Target KPI, bisa berbeda per orang',
            ],
          ]
        : [
            ['Saat ini', 'dari posisi kasus sekarang, tidak ikut periode'],
            ['Periode terpilih', 'dari keputusan di dalam periode'],
            [
              'Cakupan',
              scope
                ? `hanya ${scope.charAt(0).toLowerCase()}${scope.slice(1)}`
                : 'semua cabang',
            ],
            ['Target', 'diatur Admin Credit Policy di Pengaturan › Target KPI'],
          ],
  };
}

function buildManagement({
  user,
  cases,
  now,
  range,
}: BuildInput): ManagementDashboard {
  const prev = previousRange(range);
  const scoped = cases.filter((c) => inScope(c, user.key));
  const active = scoped.filter(isActive);
  const ended = (stage: 'DONE' | 'REJ', r: Range) =>
    cases.filter((c) => c.stage === stage && inRange(c.endAt, r));
  const done = ended('DONE', range);
  const rej = ended('REJ', range);
  const doneP = ended('DONE', prev);
  const rejP = ended('REJ', prev);
  const tat = (list: Case[]) =>
    list.length
      ? list.reduce((sum, c) => sum + ((c.endAt ?? c.upd) - c.created), 0) /
        list.length /
        3600_000
      : null;
  const approval = (d: Case[], r: Case[]) =>
    d.length + r.length ? d.length / (d.length + r.length) : null;
  const all = decisionStats(decisionRows(cases, range), range);
  const allP = decisionStats(decisionRows(cases, prev), prev);
  const over = active.filter((c) => slaOf(c, now)?.state === 'over');
  const near = active.filter((c) => slaOf(c, now)?.state === 'near');
  const mine = myWorkOf(user, cases);
  const canWork = can(user.role, 'work');

  const rows = ACTIVE_STAGE_ORDER.map((stage) => {
    const list = active.filter((c) => c.stage === stage);
    const count = (state: string) =>
      list.filter((c) => slaOf(c, now)?.state === state).length;
    return {
      stage,
      n: list.length,
      ok: count('ok'),
      near: count('near'),
      over: count('over'),
    };
  }).filter((row) => row.n);
  const max = Math.max(1, ...rows.map((row) => row.n));

  const products = ['SIMFAST LB Used Car', 'SIMFAST JB Used Car', 'Two Wheels'];
  const maxProduct = Math.max(
    1,
    ...products.map((p) => cases.filter((c) => c.prodType === p).length),
  );

  return {
    tier: 'T3',
    subtitle: `Portofolio pengajuan kredit · per ${formatDateTime(now)}`,
    myWorklist: mine.length
      ? {
          total: mine.length,
          over: mine.filter((c) => slaOf(c, now)?.state === 'over').length,
        }
      : null,
    alerts: canWork ? alertsFor(user, cases, now) : null,
    current: [
      tile({
        id: 'active',
        label: 'Pengajuan berjalan',
        value: active.length,
        format: fmtInt,
        sub: `dari ${cases.length} pengajuan`,
        definition: 'Pengajuan yang belum selesai, ditolak, atau dibatalkan.',
        href: '/pengajuan?status=berjalan',
      }),
      tile({
        id: 'over',
        label: 'Lewat SLA',
        value: over.length,
        format: fmtInt,
        alert: over.length > 0,
        sub: `${near.length} lagi mendekati batas`,
        definition:
          'Pengajuan berjalan yang lama di tahap sekarang melebihi SLA tahap itu.',
        href: '/laporan/pipeline-tat',
      }),
      tile({
        id: 'principal',
        label: 'Nilai pokok hutang berjalan',
        value: active.reduce((sum, c) => sum + c.ph, 0),
        format: formatRupiah,
        sub: 'semua pengajuan aktif',
        definition: 'Jumlah pokok hutang semua pengajuan berjalan.',
        href: '/pengajuan?status=berjalan',
      }),
    ],
    period: [
      tile({
        id: 'sla',
        label: 'Keputusan dalam SLA',
        value: all.sla,
        previous: allP.sla,
        format: formatPercent,
        target: KPI_TARGETS.T3.sla,
        definition:
          'Semua keputusan manusia (CA sampai Director) di periode yang diambil sebelum batas SLA tahapnya.',
        href: '/laporan/pipeline-tat',
      }),
      tile({
        id: 'tat',
        label: 'Rata-rata TAT sampai cair',
        value: tat(done),
        previous: tat(doneP),
        format: formatDuration,
        target: KPI_TARGETS.T3.tatH,
        compare: '<=',
        definition:
          'Rata-rata waktu dari Create sampai Disbursement untuk pengajuan yang cair di periode.',
        href: '/pengajuan?status=selesai',
      }),
      tile({
        id: 'approval',
        label: 'Approval rate',
        value: approval(done, rej),
        previous: approval(doneP, rejP),
        format: formatPercent,
        target: KPI_TARGETS.T3.appr,
        definition:
          'Cair ÷ (cair + ditolak) untuk pengajuan yang selesai di periode. Pembatalan tidak dihitung.',
        href: '/pengajuan?status=selesai',
      }),
      tile({
        id: 'finished',
        label: 'Pengajuan selesai',
        value: done.length + rej.length,
        previous: doneP.length + rejP.length || null,
        format: fmtInt,
        sub: `${done.length} cair · ${rej.length} ditolak`,
        definition: 'Pengajuan yang cair atau ditolak di periode.',
        href: '/pengajuan',
      }),
    ],
    stages: rows.map((row) => ({
      key: row.stage,
      label: STAGES[row.stage].label,
      href: `/pengajuan?tahap=${row.stage}`,
      total: row.n,
      overCount: row.over,
      ariaLabel: `${row.n} pengajuan, ${row.over} lewat SLA`,
      segments: [
        {value: (row.ok / max) * 100, tone: 's1'},
        {value: (row.near / max) * 100, tone: 's2'},
        {value: (row.over / max) * 100, tone: 's3'},
      ],
    })),
    oldest: active
      .slice()
      .sort(bySlaUrgency(now))
      .slice(0, 6)
      .map((c) => ({
        id: c.id,
        name: c.name,
        stage: STAGES[c.stage].label,
        holder: c.owner
          ? (DEMO_USERS.find((u) => u.key === c.owner)?.name ?? c.owner)
          : (STAGES[c.stage].workbasket ?? 'Sistem'),
        sla: slaVM(c, now),
      })),
    source: {
      caption: `${cases.length} pengajuan, periode ${formatDate(Math.min(...cases.map((c) => c.created)))} – ${formatDate(now)}`,
      submission: products.map((p) => {
        const showroom = cases.filter(
          (c) => c.prodType === p && c.sub === 'SHOWROOM',
        ).length;
        const cmo = cases.filter(
          (c) => c.prodType === p && c.sub === 'CMO',
        ).length;
        return {
          key: p,
          label: p.replace('SIMFAST ', ''),
          total: showroom + cmo,
          ariaLabel: `${showroom} showroom, ${cmo} CMO`,
          segments: [
            {value: (showroom / maxProduct) * 100, tone: 'blue'},
            {value: (cmo / maxProduct) * 100, tone: 'near'},
          ],
        };
      }),
      approval: (['NORMAL', 'QUICK', 'INSTANT'] as const).map((key) => {
        const n = cases.filter((c) => (c.appCat ?? 'NORMAL') === key).length;
        return {
          key,
          label: APPROVAL_CATEGORY_LABEL[key],
          total: n,
          segments: [{value: (n / cases.length) * 100, tone: 's1'}],
        };
      }),
    },
    definitions: [
      ['Saat ini', 'dari posisi kasus sekarang, tidak ikut periode'],
      ['Periode terpilih', 'dari keputusan dan penyelesaian di dalam periode'],
      ['Target', 'diatur Admin Credit Policy di Pengaturan › Target KPI'],
    ],
  };
}

export function buildDashboard(input: BuildInput): DashboardVM {
  const tier: Tier = tierOf(input.user.role);
  return tier === 'T3' ? buildManagement(input) : buildPersonal(input);
}
