import type {Role} from './schema';

/** Hak akses menu & aksi (UAM), sama dengan matriks bawaan prototipe. */
export type Permission =
  'dash' | 'work' | 'apps' | 'rep' | 'set' | 'dl' | 'point' | 'leave';

const ALL: readonly Role[] = [
  'CA',
  'CASH',
  'KORWIL',
  'BM',
  'DEPT',
  'DIV',
  'GH',
  'STRAT',
  'DIR',
  'ADMIN',
  'AUDIT',
  'RISK',
];

export const DEFAULT_UAM: Record<Permission, readonly Role[]> = {
  dash: ALL,
  work: ['CA', 'CASH', 'KORWIL', 'BM', 'DEPT', 'DIV', 'GH', 'STRAT', 'DIR'],
  apps: ALL,
  rep: [
    'CASH',
    'KORWIL',
    'BM',
    'DEPT',
    'DIV',
    'GH',
    'STRAT',
    'DIR',
    'ADMIN',
    'AUDIT',
    'RISK',
  ],
  set: ['CASH', 'DIV', 'GH', 'DIR', 'ADMIN', 'AUDIT', 'RISK'],
  dl: ['DIV', 'GH', 'DIR', 'ADMIN', 'AUDIT', 'RISK'],
  point: ['ADMIN'],
  leave: ['ADMIN', 'CASH'],
};

export function can(role: Role, permission: Permission) {
  return DEFAULT_UAM[permission].includes(role);
}
