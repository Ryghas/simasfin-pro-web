import {defineConfig, globalIgnores} from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import prettier from 'eslint-plugin-prettier';
import prettierConfig from 'eslint-config-prettier';

// Aturan disamakan dengan simasfin-app (eslint.config.js), ditambah preset Next.js.
const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ['**/*.{ts,tsx,js,jsx,mjs}'],
    plugins: {prettier},
    rules: {
      // ============ React ============
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',

      // ============ TypeScript ============
      '@typescript-eslint/no-unused-vars': [
        'warn',
        {argsIgnorePattern: '^_', varsIgnorePattern: '^_'},
      ],
      // Lebih ketat dari simasfin-app (warn): standar web melarang `any`.
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-imports': [
        'warn',
        {prefer: 'type-imports'},
      ],

      // ============ ES6+ ============
      'prefer-const': 'error',
      'no-var': 'error',
      'prefer-arrow-callback': 'error',
      'arrow-body-style': ['warn', 'as-needed'],
      'prefer-template': 'warn',
      'prefer-destructuring': ['warn', {array: false, object: true}],
      'prefer-rest-params': 'error',
      'prefer-spread': 'error',
      'object-shorthand': ['warn', 'always'],
      'no-duplicate-imports': 'error',

      // ============ Prettier ============
      'prettier/prettier': 'error',

      // ============ Umum ============
      'no-console': ['warn', {allow: ['warn', 'error']}],
      eqeqeq: ['error', 'always'],
      curly: ['error', 'all'],
    },
  },
  {
    // Berkas config CommonJS (mis. .prettierrc.js) memang butuh require/module.exports.
    files: ['**/*.config.{js,cjs}', '.prettierrc.js'],
    rules: {'@typescript-eslint/no-require-imports': 'off'},
  },
  // Prettier harus terakhir supaya mematikan aturan format yang bentrok.
  prettierConfig,
  globalIgnores([
    '.next/**',
    'out/**',
    'build/**',
    'coverage/**',
    'next-env.d.ts',
  ]),
]);

export default eslintConfig;
