// Disamakan dengan simasfin-app: Conventional Commits, type & subject huruf kecil.
const config = {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'type-enum': [
      2,
      'always',
      [
        'feat', // Fitur baru
        'fix', // Perbaikan bug
        'docs', // Dokumentasi
        'style', // Formatting, tanpa perubahan logika
        'refactor', // Restrukturisasi kode
        'perf', // Peningkatan performa
        'test', // Menambah/memperbaiki test
        'build', // Build system / dependency
        'ci', // Konfigurasi CI
        'chore', // Pekerjaan pemeliharaan
        'revert', // Revert commit sebelumnya
      ],
    ],
    'type-case': [2, 'always', 'lower-case'],
    'type-empty': [2, 'never'],
    'subject-empty': [2, 'never'],
    'subject-case': [2, 'always', 'lower-case'],
    'header-max-length': [2, 'always', 100],
  },
};

export default config;
