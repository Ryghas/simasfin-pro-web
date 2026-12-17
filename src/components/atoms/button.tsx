import Link from 'next/link';
import type {ComponentProps} from 'react';

import {cx} from '@/lib/class-names';

/** primary = merah (aksi utama), outline = garis, neutral = abu (batal). */
export type ButtonVariant = 'primary' | 'outline' | 'neutral';
export type ButtonSize = 'md' | 'sm';

interface ButtonStyleProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary: 'btn-p',
  outline: 'btn-o',
  neutral: 'btn-n',
};

function buttonClassName(
  {variant = 'primary', size = 'md'}: ButtonStyleProps,
  className?: string,
) {
  return cx('btn', VARIANT_CLASS[variant], size === 'sm' && 'sm', className);
}

/** Atom tombol. `type` default "button" supaya tidak tak sengaja submit form. */
export function Button({
  variant,
  size,
  className,
  type = 'button',
  ...rest
}: ComponentProps<'button'> & ButtonStyleProps) {
  return (
    <button
      type={type}
      className={buttonClassName({variant, size}, className)}
      {...rest}
    />
  );
}

/** Link navigasi yang tampil seperti tombol. */
export function ButtonLink({
  variant,
  size,
  className,
  ...rest
}: ComponentProps<typeof Link> & ButtonStyleProps) {
  return (
    <Link className={buttonClassName({variant, size}, className)} {...rest} />
  );
}
