import {z} from 'zod';

/** Peran pengguna, mengikuti access group di prototipe SimasFin PRO Revamp. */
export const RoleSchema = z.enum([
  'CA',
  'CASH',
  'KORWIL',
  'BM',
  'DEPT',
  'DIV',
  'GH',
  'DIR',
  'STRAT',
  'ADMIN',
  'AUDIT',
  'RISK',
]);
export type Role = z.infer<typeof RoleSchema>;

export const ROLE_LABEL: Record<Role, string> = {
  CA: 'CA',
  CASH: 'CA Sec. Head',
  KORWIL: 'CC Korwil',
  BM: 'CC Branch Manager',
  DEPT: 'CC Credit Ops Dept Head',
  DIV: 'CC Credit Ops Div Head',
  GH: 'CC Credit Risk Mgt Group Head',
  DIR: 'CC Director',
  STRAT: 'CC Strategic Mkt GH',
  ADMIN: 'Admin Credit Policy',
  AUDIT: 'Auditor Internal (baca saja)',
  RISK: 'Risk Management (baca saja)',
};

export const UserSchema = z.object({
  key: z.string().min(1),
  name: z.string().min(1),
  nik: z.string().regex(/^\d+$/),
  role: RoleSchema,
  branch: z.string().optional(),
  regions: z.array(z.string()).optional(),
});
export type User = z.infer<typeof UserSchema>;

/** Data pengguna yang boleh sampai ke client: tanpa field sesi apa pun. */
export interface SessionUser {
  key: string;
  name: string;
  nik: string;
  role: Role;
  roleLabel: string;
  /** "Cabang 2 - BANDUNG" / "Wilayah MALUKU", atau null bila tidak terbatas. */
  scope: string | null;
  loginAt: string;
}

export const LoginSchema = z.object({
  nik: z.string().trim().min(1, 'NIK wajib diisi.'),
  password: z.string().min(1, 'Kata sandi wajib diisi.'),
});

export interface LoginState {
  error: string | null;
  /** Field yang salah, untuk aria-invalid + fokus. */
  field: 'nik' | 'password' | null;
  nik: string;
}

export function scopeLabel(user: Pick<User, 'branch' | 'regions'>) {
  if (user.branch) {
    return `Cabang ${user.branch}`;
  }
  if (user.regions?.length) {
    return `Wilayah ${user.regions.join(', ')}`;
  }
  return null;
}

export function initials(name: string) {
  return name
    .split(' ')
    .map((word) => word[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}
