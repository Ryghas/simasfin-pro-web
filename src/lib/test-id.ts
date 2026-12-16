/**
 * Test ID untuk automation QA (Playwright/Selenium) — port dari `@simasfin/shared` di simasfin-app.
 *
 * Format: `page_type_name` (huruf kecil, dipisah underscore). Di web dipasang ke atribut `data-testid`.
 * Contoh: `login_btn_submit`, `login_input_email`, `home_card_backend_status`.
 */
export const TEST_ID_TYPE_ALIASES = {
  // Tipe kanonik
  btn: 'btn',
  input: 'input',
  select: 'select',
  chk: 'chk',
  radio: 'radio',
  form: 'form',
  link: 'link',
  table: 'table',
  row: 'row',
  cell: 'cell',
  alert: 'alert',
  validation_error: 'validation_error',
  nav: 'nav',
  tab: 'tab',
  modal: 'modal',
  lbl: 'lbl',
  icon: 'icon',
  card: 'card',
  item: 'item',
  list: 'list',
  tooltip: 'tooltip',
  image: 'image',
  title: 'title',
  footer: 'footer',
  header: 'header',

  // Alias sesuai dokumen pedoman QA
  button: 'btn',
  checkbox: 'chk',
  label: 'lbl',
} as const;

export type TestIdTypeInput = keyof typeof TEST_ID_TYPE_ALIASES;
export type TestIdType = (typeof TEST_ID_TYPE_ALIASES)[TestIdTypeInput];

const normalizeToken = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');

export function resolveTestIdType(type: string, strict = false): string {
  const key = normalizeToken(type);
  const resolved = TEST_ID_TYPE_ALIASES[key as TestIdTypeInput];
  if (!resolved) {
    if (strict) {
      throw new Error(`Tipe test id tidak dikenal: ${type}`);
    }
    return key;
  }
  return resolved;
}

/**
 * Membangun test id yang konsisten. Tipe diketik ketat (`TestIdTypeInput`) supaya
 * typo seperti `buton` ketahuan saat compile, bukan saat QA menjalankan suite.
 */
export function buildTestId(
  page: string,
  type: TestIdTypeInput,
  name: string,
): string {
  return [
    normalizeToken(page),
    resolveTestIdType(type, true),
    normalizeToken(name),
  ]
    .filter(Boolean)
    .join('_');
}

export function isValidTestId(id: string): boolean {
  return /^[a-z0-9]+(?:_[a-z0-9]+)*$/.test(id);
}
