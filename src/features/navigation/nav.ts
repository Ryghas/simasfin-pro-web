import {can} from '@/features/auth/access';
import type {Role} from '@/features/auth/schema';

export type NavIcon = 'dash' | 'inbox' | 'doc' | 'chart' | 'gear';

export interface NavLink {
  href: string;
  label: string;
  /** Angka badge (mis. isi Worklist); 0 atau kosong tidak ditampilkan. */
  count?: number;
}

/** Angka badge menu Pekerjaan Saya, dihitung server dari data kasus. */
export interface NavCounts {
  worklist: number;
  queue: number;
}

export interface NavGroup {
  id: string;
  label: string;
  icon: NavIcon;
  /** Grup tanpa sub-menu langsung menuju href ini. */
  href?: string;
  items: NavLink[];
}

/**
 * Menu utama, satu sumber kebenaran untuk sidebar. Struktur dan aturan tampil
 * per peran sama dengan prototipe: grup disembunyikan bila perannya tidak
 * punya hak akses, sub-menu tertentu hanya untuk peran tertentu.
 */
export function buildNav(role: Role, counts?: NavCounts): NavGroup[] {
  const groups: NavGroup[] = [
    {
      id: 'dash',
      label: 'Dashboard',
      icon: 'dash',
      href: '/dashboard',
      items: [],
    },
  ];

  if (can(role, 'work')) {
    const items: NavLink[] = [
      {href: '/pekerjaan/worklist', label: 'Worklist', count: counts?.worklist},
    ];
    if (role === 'CA' || role === 'CASH') {
      items.push({
        href: '/pekerjaan/antrian',
        label: role === 'CASH' ? 'Assign ke CA' : 'Antrian',
        count: counts?.queue,
      });
    }
    items.push({href: '/pekerjaan/sudah-diproses', label: 'Sudah Diproses'});
    if (role === 'BM' || role === 'KORWIL') {
      items.push({href: '/pekerjaan/reassign', label: 'Reassign'});
    }
    groups.push({id: 'kerja', label: 'Pekerjaan Saya', icon: 'inbox', items});
  }

  if (can(role, 'apps')) {
    groups.push({
      id: 'peng',
      label: 'Pengajuan',
      icon: 'doc',
      items: [{href: '/pengajuan', label: 'Semua Pengajuan'}],
    });
  }

  if (can(role, 'rep')) {
    groups.push({
      id: 'lap',
      label: 'Laporan',
      icon: 'chart',
      items: [
        {href: '/laporan/pipeline-tat', label: 'Pipeline & TAT'},
        {href: '/laporan/ringkasan-status', label: 'Ringkasan Status'},
      ],
    });
  }

  if (can(role, 'set')) {
    const items: NavLink[] = [
      {href: '/pengaturan/matriks-kewenangan', label: 'Matriks Kewenangan'},
      {href: '/pengaturan/sla', label: 'SLA per Tahap'},
      {href: '/pengaturan/target-kpi', label: 'Target KPI'},
    ];
    if (can(role, 'leave')) {
      items.push({href: '/pengaturan/cuti-delegasi', label: 'Cuti & Delegasi'});
    }
    if (can(role, 'point')) {
      items.push({href: '/pengaturan/pointing', label: 'Pointing Aplikasi'});
    }
    items.push(
      {href: '/pengaturan/hak-akses', label: 'Hak Akses (UAM)'},
      {href: '/pengaturan/log-email', label: 'Log Notifikasi Email'},
      {href: '/pengaturan/audit-trail', label: 'Log & Audit Trail'},
    );
    groups.push({id: 'set', label: 'Pengaturan', icon: 'gear', items});
  }

  return groups;
}

/** Grup yang memuat path aktif (detail pengajuan ikut grup Pengajuan). */
export function activeGroupId(groups: NavGroup[], pathname: string) {
  const hit = groups.find(
    (group) =>
      group.href === pathname ||
      group.items.some(
        (item) =>
          pathname === item.href || pathname.startsWith(`${item.href}/`),
      ),
  );
  return hit?.id ?? null;
}
