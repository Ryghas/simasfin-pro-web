import type {ComponentProps} from 'react';

import {cx} from '@/lib/class-names';

type FieldSize = 'md' | 'sm';

/** Atom input teks/tanggal (.inp di prototipe). */
export function Input({
  size,
  className,
  ...rest
}: Omit<ComponentProps<'input'>, 'size'> & {size?: FieldSize}) {
  return (
    <input className={cx('inp', size === 'sm' && 'sm', className)} {...rest} />
  );
}

/** Atom select (.sel di prototipe). */
export function Select({
  size,
  className,
  ...rest
}: Omit<ComponentProps<'select'>, 'size'> & {size?: FieldSize}) {
  return (
    <select className={cx('sel', size === 'sm' && 'sm', className)} {...rest} />
  );
}
