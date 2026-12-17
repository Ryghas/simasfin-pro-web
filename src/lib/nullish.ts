/** Pengganti `x == null` (aturan eqeqeq melarang ==). */
export const isNil = (value: unknown): value is null | undefined =>
  value === null || value === undefined;
