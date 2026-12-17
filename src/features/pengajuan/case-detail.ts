import {findDemoUserByKey} from '@/features/auth/demo-users';
import {ROLE_LABEL} from '@/features/auth/schema';
import {
  formatDateTime,
  formatDuration,
  formatPercent,
  formatRupiah,
  formatSlaLimit,
} from '@/lib/format';

import {
  applicationScore,
  approvalChain,
  branchClass,
  DSR_LIMIT,
  finalApprover,
  fullPath,
  LTV_LIMIT,
  racItems,
  RAPINDO_ACTIVE,
  RAPINDO_NOT_FOUND,
  RAPINDO_OK,
  simasfinScore,
  type RacItem,
  type RacState,
} from './approval';
import {holdRows, isActive, isReturnedHere, isReturnResult} from './case-logic';
import {slaVM, statusVM, type SlaVM, type StatusVM} from './case-view';
import type {Case} from './schema';
import {
  APPROVAL_CATEGORY_LABEL,
  DEFAULT_SLA_HOURS,
  RETURN_LABEL,
  STAGES,
  type StageKey,
} from './stages';

/** VIEW MODEL workspace kasus (baca saja): header, risiko, ringkasan, alur, riwayat. */

type Tone = 'good' | 'warn' | 'bad' | null;

export interface RiskItemVM {
  label: string;
  value: string;
  title?: string;
  tone: Tone;
  long?: boolean;
}

export interface FlowStepVM {
  label: string;
  state: 'done' | 'cur' | 'rej' | 'todo';
  sub: string;
  assignment: string;
  note: string;
  returns: number;
}

export interface TimelineVM {
  kind: 'done' | 'ret' | 'rej' | 'asg';
  step: string;
  result: string;
  who: string;
  at: string;
  note: string;
}

export interface HoldRowVM {
  stage: string;
  holder: string;
  role: string;
  kind: 'person' | 'queue' | 'sys';
  how: string;
  start: string;
  end: string;
  current: boolean;
  duration: string;
  result: string;
  isReturn: boolean;
}

export interface CaseDetailVM {
  id: string;
  name: string;
  subtitle: string;
  status: StatusVM;
  deviation: boolean;
  sla: (SlaVM & {stage: string}) | null;
  /** Kalimat posisi kasus (kosong bila pengguna sendiri pemegangnya). */
  where: string | null;
  returnNote: {
    label: string;
    from: string;
    by: string;
    at: string;
    note: string;
  } | null;
  stageNote: string | null;
  isHolder: boolean;
  /** CA dan kasus ini paling atas di Antrian CA. */
  canTake: boolean;
  risk: {
    financing: RiskItemVM[];
    eligibility: RiskItemVM[];
    scoring: RiskItemVM[];
  };
  summary: {
    rac: RacItem[];
    application: [string, string][];
    scheme: {
      label: string;
      proposed: string;
      proposal: string | null;
      current: string;
    }[];
    rate: string;
    rapindo: {
      status: string;
      tone: 'green' | 'red' | 'amber';
      warning: string | null;
      manual: boolean;
    };
  };
  flow: {
    steps: FlowStepVM[];
    final: string;
    initial: string;
    returns: {
      from: string;
      to: string;
      label: string;
      by: string;
      at: string;
      note: string;
    }[];
  };
  history: {
    holds: HoldRowVM[];
    people: string[];
    notes: [string, string][];
    timeline: TimelineVM[];
  };
}

const HOLD_LABEL: Record<Case['hold'][number]['mode'], string> = {
  queue: 'Masuk antrian',
  pick: 'Diambil sendiri dari antrian',
  assign: 'Diassign',
  auto: 'Otomatis ke worklist',
  return: 'Dikembalikan ke worklist',
  point: 'Pointing oleh Admin',
  sys: 'Diproses sistem / pihak luar',
};

const NOTE_LABEL: Partial<Record<StageKey, string>> = {
  CA: 'Credit Analyst Report',
  CASH: 'Credit Analyst Sect Head Report',
  BM: 'CC Branch Manager Report',
  KORWIL: 'CC Korwil Report',
  DEPT: 'CC Credit Ops Dept Head Report',
  DIV: 'CC Credit Ops Div Head Report',
  GH: 'CC Credit Risk Mgt GH Report',
  DIR: 'CC Director Report',
  STRAT: 'CC Strategic Report',
};

const userName = (key: string | null | undefined) =>
  key ? (findDemoUserByKey(key)?.name ?? key) : '';
const millions = (value: number) =>
  `${Math.round(value / 1e6).toLocaleString('id-ID')} jt`;
const returnSource = (from: string) =>
  from === 'RFU' ? 'CMO (SIMFAST)' : (STAGES[from as StageKey]?.label ?? from);
const toneOf = (state: RacState): Tone => (state === 'ok' ? 'good' : state);
const SCORE_TONE: Record<string, Tone> = {
  GREEN: 'good',
  YELLOW: 'warn',
  RED: 'bad',
  LOW: 'good',
  MEDIUM: 'warn',
  HIGH: 'bad',
};

function whereText(c: Case) {
  if (c.stage === 'DONE') {
    return `Pengajuan sudah disetujui dan dicairkan${c.endAt ? ` ${formatDateTime(c.endAt)}` : ''}.`;
  }
  if (c.stage === 'CANCEL') {
    return `${c.pos}. Tidak masuk blacklist; debitur bisa langsung mengajukan ulang.`;
  }
  if (c.stage === 'REJ') {
    return `Pengajuan ditolak di ${c.pos}${c.rejBy ? ` oleh ${c.rejBy}` : ''}.`;
  }
  if (c.owner) {
    const owner = findDemoUserByKey(c.owner);
    return `Sedang dipegang ${owner?.name ?? c.owner}${owner ? ` (${ROLE_LABEL[owner.role]})` : ''}.`;
  }
  const stage = STAGES[c.stage];
  return stage.workbasket
    ? `Menunggu di ${stage.workbasket}.`
    : `Sedang diproses sistem: ${stage.label}.`;
}

function stageNote(c: Case) {
  if (c.stage === 'HOLDRAP') {
    return 'Ditahan di Hold by Rapindo: menunggu status BPKB dari Rapindo sebelum pencairan. Sistem mencoba ulang otomatis.';
  }
  if (c.stage === 'SCHEMA') {
    return 'Menunggu jawaban nasabah atas skema baru lewat SIMFAST.';
  }
  if (c.stage === 'RFU') {
    return 'Menunggu CMO memperbarui data atau dokumen di SIMFAST (Request For Update).';
  }
  return null;
}

function rapindoVM(c: Case) {
  if (c.rapindo === RAPINDO_OK) {
    return {
      status: c.rapindo,
      tone: 'green' as const,
      warning: null,
      manual: !!c.rapOk,
    };
  }
  const warning =
    c.rapindo === RAPINDO_ACTIVE
      ? 'BPKB tercatat aktif sebagai jaminan pinjaman lain di Rapindo. CA wajib memastikan pinjaman itu dilunasi atau BPKB dilepas sebelum memberi rekomendasi.'
      : c.rapindo === RAPINDO_NOT_FOUND
        ? 'BPKB tidak ditemukan di sistem Rapindo. CA wajib memastikan keaslian dan status BPKB secara manual.'
        : 'Rapindo tidak memberi status BPKB. CA wajib memastikan BPKB tidak sedang dijaminkan sebelum memberi rekomendasi.';
  return {
    status: c.rapindo,
    tone: c.rapindo === RAPINDO_ACTIVE ? ('red' as const) : ('amber' as const),
    warning,
    manual: !!c.rapOk,
  };
}

function flowVM(c: Case) {
  const path = fullPath(c);
  const firstHuman = path.findIndex((s) => STAGES[s].role);
  const items = [
    {
      key: null as StageKey | null,
      label: 'Pemeriksaan sistem',
      hint: 'SLIK, risk engine, scoring, data completion',
      stages: path.slice(0, firstHuman),
    },
    ...path.slice(firstHuman).map((s) => ({
      key: s as StageKey | null,
      label: STAGES[s].label,
      hint: '',
      stages: [s],
    })),
  ];
  const indexOf = (s: StageKey | null | undefined) =>
    s ? items.findIndex((it) => it.stages.includes(s)) : -1;
  const current =
    c.stage === 'RFU'
      ? (c.rfuFrom ?? 'CA')
      : c.stage === 'SCHEMA'
        ? (c.schemaNext ?? 'DISB')
        : c.stage;
  const ended = c.stage === 'REJ' || c.stage === 'CANCEL';
  let ci =
    c.stage === 'DONE'
      ? items.length
      : ended
        ? indexOf(c.rejAt)
        : indexOf(current);
  if (ci < 0) {
    ci = ended ? items.length - 1 : 0;
  }
  const lastDecision = (stages: StageKey[]) =>
    c.tl
      .filter((e) => stages.some((s) => e.step === STAGES[s].label) && e.res)
      .pop();
  const assignmentFor = (stages: StageKey[]) => {
    const entry = c.tl
      .filter(
        (e) =>
          e.step === 'Penugasan' &&
          stages.some((s) => e.note.startsWith(`${STAGES[s].label}:`)),
      )
      .pop();
    return entry ? entry.note.split(': ').slice(1).join(': ') : '';
  };
  const steps: FlowStepVM[] = items.map((it, i) => {
    const state: FlowStepVM['state'] =
      i < ci ? 'done' : i === ci ? (ended ? 'rej' : 'cur') : 'todo';
    const decision = lastDecision(it.stages);
    let sub: string;
    if (state === 'done' || state === 'rej') {
      sub = decision
        ? `${decision.who} · ${decision.res} · ${formatDateTime(decision.t)}`
        : 'Selesai';
    } else if (state === 'cur') {
      sub =
        c.stage === 'RFU'
          ? 'Menunggu CMO memperbarui dokumen di SIMFAST'
          : c.stage === 'SCHEMA'
            ? 'Menunggu nasabah mengonfirmasi skema baru'
            : c.owner
              ? `Dipegang ${userName(c.owner)}`
              : it.key && STAGES[it.key].workbasket
                ? `Di ${STAGES[it.key].workbasket}`
                : 'Diproses sistem';
    } else {
      const sla = it.key ? DEFAULT_SLA_HOURS[it.key] : undefined;
      sub = it.hint || (sla ? `SLA ${formatSlaLimit(sla)}` : 'Sistem');
    }
    return {
      label: it.label,
      state,
      sub,
      assignment: assignmentFor(it.stages),
      note:
        (state === 'done' || state === 'rej') &&
        decision?.note &&
        it.key &&
        STAGES[it.key].role
          ? decision.note
          : '',
      returns: c.revs.filter(
        (r) => it.stages.includes(r.to as StageKey) && r.kind !== 'RFU',
      ).length,
    };
  });
  return {
    steps,
    final: finalApprover(c),
    initial: c.fin0 ?? finalApprover(c),
    returns: c.revs.map((r) => ({
      from: returnSource(r.from),
      to: r.to === 'RFU' ? 'CMO (SIMFAST)' : returnSource(r.to),
      label: RETURN_LABEL[r.kind] ?? r.kind,
      by: r.by,
      at: formatDateTime(r.at),
      note: r.note,
    })),
  };
}

function historyVM(c: Case, now: number) {
  const holds = c.hold.slice().sort((a, b) => a.at - b.at);
  const rows = holdRows(c);
  const holdVMs: HoldRowVM[] = rows.map((row, i) => {
    const hold = holds[i];
    const next = holds[i + 1];
    const how =
      hold.mode === 'assign' && hold.from
        ? `Dipindah ${hold.by} dari ${hold.from}`
        : hold.mode === 'assign'
          ? `Diassign ${hold.by}`
          : HOLD_LABEL[hold.mode];
    const queueResult =
      hold.mode === 'queue' && next
        ? next.mode === 'pick'
          ? `Diambil ${next.to}`
          : `Diassign ke ${next.to}`
        : next && next.stage === hold.stage && !row.result
          ? `Dipindah ke ${next.to}`
          : '';
    const end = row.current ? now : (row.end ?? row.start);
    return {
      stage: STAGES[row.stage].label,
      holder: hold.to,
      role: hold.role,
      kind:
        hold.mode === 'queue'
          ? 'queue'
          : hold.mode === 'sys'
            ? 'sys'
            : 'person',
      how,
      start: formatDateTime(row.start),
      end: row.end ? formatDateTime(row.end) : '',
      current: row.current,
      duration: formatDuration((end - row.start) / 3_600_000),
      result: row.result || queueResult,
      isReturn: !!row.result && isReturnResult(row.result),
    };
  });
  const noteStages: StageKey[] = ['CA', 'CASH', ...approvalChain(c)];
  return {
    holds: holdVMs,
    people: [
      ...new Set(
        holds
          .filter((h) => h.mode !== 'queue' && h.mode !== 'sys')
          .map((h) => h.to),
      ),
    ],
    notes: noteStages.map((stage): [string, string] => {
      const decision = c.tl
        .filter((e) => e.step === STAGES[stage].label && e.res)
        .pop();
      return [
        NOTE_LABEL[stage] ?? STAGES[stage].label,
        decision?.note || c.notes[stage] || '',
      ];
    }),
    timeline: c.tl
      .slice()
      .sort((a, b) => a.t - b.t)
      .map((e): TimelineVM => ({
        kind:
          e.res === 'REJECT' || /DITOLAK/.test(e.res)
            ? 'rej'
            : isReturnResult(e.res)
              ? 'ret'
              : e.step === 'Penugasan'
                ? 'asg'
                : 'done',
        step: e.step,
        result: e.res,
        who: e.who,
        at: formatDateTime(e.t),
        note: e.note,
      })),
  };
}

export function buildCaseDetail(
  c: Case,
  now: number,
  user: {key: string; role: string},
  isNextInQueue: boolean,
): CaseDetailVM {
  const rac = racItems(c);
  const passed = rac.filter((i) => i.state === 'ok').length;
  const dsr = rac.find((i) => i.name === 'DSR');
  const ltv = rac.find((i) => i.name === 'Ratio LTV');
  const sla = slaVM(c, now);
  const isHolder = c.owner === user.key && isActive(c);
  const returned = isReturnedHere(c) && c.ret ? c.ret : null;
  const app = applicationScore(c);
  const smf = simasfinScore(c);
  const proposal = c.proposal ?? null;
  const scheme = (
    [
      ['DP', (x: {dp: number}) => formatRupiah(x.dp)],
      ['Tenor', (x: {tenor: number}) => `${x.tenor} bln`],
      ['Angsuran', (x: {inst: number}) => formatRupiah(x.inst)],
    ] as const
  ).map(([label, fmt]) => ({
    label,
    proposed: fmt(c.proposed),
    proposal: proposal ? fmt(proposal) : null,
    current: fmt(c),
  }));

  return {
    id: c.id,
    name: c.name,
    subtitle: [
      c.prodType,
      c.branch,
      c.tx === 'Normal' ? 'Transaksi normal' : c.tx,
      c.cat === 'REPEAT ORDER' ? 'Repeat order' : 'Nasabah baru',
      `diajukan ${formatDateTime(c.created)} via ${c.sub}`,
    ].join(' · '),
    status: statusVM(c),
    deviation: c.dev,
    sla: sla ? {...sla, stage: STAGES[c.stage].label} : null,
    where: isHolder ? null : whereText(c),
    returnNote: returned
      ? {
          label: RETURN_LABEL[returned.kind] ?? returned.kind,
          from: returnSource(returned.from),
          by: returned.by,
          at: formatDateTime(returned.at),
          note: returned.note,
        }
      : null,
    stageNote: stageNote(c),
    isHolder,
    canTake: user.role === 'CA' && isNextInQueue,
    risk: {
      financing: [
        {label: 'OTR', value: millions(c.otr), tone: null},
        {
          label: 'Pokok hutang (Rp)',
          value: formatRupiah(c.ph).replace(/^Rp\s*/, ''),
          title: formatRupiah(c.ph),
          tone: null,
          long: true,
        },
        {
          label: 'Angsuran (Rp)',
          value: formatRupiah(c.inst).replace(/^Rp\s*/, ''),
          title: formatRupiah(c.inst),
          tone: null,
          long: true,
        },
      ],
      eligibility: [
        {
          label: `DSR ≤ ${formatPercent(DSR_LIMIT(c))}`,
          value: formatPercent(c.dsr),
          tone: dsr ? toneOf(dsr.state) : null,
        },
        {
          label: `LTV ≤ ${Math.round(LTV_LIMIT(c) * 100)}%`,
          value: formatPercent(c.ph / c.otr),
          tone: ltv?.state === 'ok' ? 'good' : 'warn',
        },
        {
          label: 'RAC',
          value: `${passed}/${rac.length} lolos`,
          tone: passed < rac.length ? 'warn' : 'good',
        },
      ],
      scoring: [
        {
          label: 'Application',
          value: `${app} ${c.appScore}`,
          tone: SCORE_TONE[app],
        },
        {
          label: 'SIMASFIN',
          value: `${smf} ${c.smfScore}`,
          tone: SCORE_TONE[smf],
        },
      ],
    },
    summary: {
      rac,
      application: [
        ['Tipe approval', APPROVAL_CATEGORY_LABEL[c.appCat ?? 'NORMAL']],
        ['Kelas cabang', branchClass(c)],
        ['Jenis pembiayaan', c.fin],
        ['Dealer', c.dealer],
        ['Marketing (CMO)', c.cmo],
        ['Wilayah', c.region],
        ['Paket program', c.paket],
      ],
      scheme,
      rate: `Bunga flat ${formatPercent(c.rate)} per tahun.`,
      rapindo: rapindoVM(c),
    },
    flow: flowVM(c),
    history: historyVM(c, now),
  };
}
