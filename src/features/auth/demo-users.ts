import type {User} from './schema';

/**
 * Akun demo dari prototipe. Semua nama dan NIK fiktif.
 * Dipakai selama endpoint login backend belum tersedia (lihat TODO.md),
 * dan hanya aktif bila DEMO_AUTH=true.
 */
export const DEMO_PASSWORD = 'demo123';

export const DEMO_USERS: readonly User[] = [
  {key: 'ca', name: 'Dimas Prakoso', nik: '21040130', role: 'CA'},
  {key: 'ca2', name: 'Sari Wulandari', nik: '21060221', role: 'CA'},
  {key: 'cash', name: 'Wulan Anggraini', nik: '20110345', role: 'CASH'},
  {
    key: 'bm',
    name: 'Hendra Saputra',
    nik: '19080412',
    role: 'BM',
    branch: '2 - BANDUNG',
  },
  {
    key: 'bm2',
    name: 'Siska Amelia',
    nik: '19110233',
    role: 'BM',
    branch: '8 - JAKARTA (CEMPAKA MAS)',
  },
  {
    key: 'bm3',
    name: 'Teddy Gunawan',
    nik: '18050471',
    role: 'BM',
    branch: '23 - JAKARTA (BSD)',
  },
  {
    key: 'bm4',
    name: 'Ayu Pertiwi',
    nik: '19030518',
    role: 'BM',
    branch: '31 - SURABAYA',
  },
  {
    key: 'bm5',
    name: 'Yohanis Latumahina',
    nik: '17120629',
    role: 'BM',
    branch: '443 - AMBON',
  },
  {
    key: 'bm6',
    name: 'La Ode Rahman',
    nik: '18090734',
    role: 'BM',
    branch: '265 - KENDARI',
  },
  {key: 'dept', name: 'Andi Kurniawan', nik: '18030277', role: 'DEPT'},
  {key: 'div', name: 'Maya Lestari', nik: '16020119', role: 'DIV'},
  {key: 'gh', name: 'Bayu Nugroho', nik: '15070031', role: 'GH'},
  {key: 'dir', name: 'Ratna Dewi', nik: '12010008', role: 'DIR'},
  {
    key: 'korwil',
    name: 'Budi Santosa',
    nik: '14060088',
    role: 'KORWIL',
    regions: ['MALUKU'],
  },
  {
    key: 'korwil2',
    name: 'Rahmat Hidayat',
    nik: '14110152',
    role: 'KORWIL',
    regions: ['SULAWESI'],
  },
  {key: 'strat', name: 'Dewi Anggraeni', nik: '13080044', role: 'STRAT'},
  {key: 'adm', name: 'Yudi Hartanto', nik: '17090054', role: 'ADMIN'},
  {key: 'aud', name: 'Fitria Handayani', nik: '13020071', role: 'AUDIT'},
  {key: 'risk', name: 'Gilang Ramadhan', nik: '15110093', role: 'RISK'},
];

export function findDemoUserByNik(nik: string) {
  return DEMO_USERS.find((user) => user.nik === nik) ?? null;
}

export function findDemoUserByKey(key: string) {
  return DEMO_USERS.find((user) => user.key === key) ?? null;
}
