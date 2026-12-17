import type {ComponentProps} from 'react';

import {cx} from '@/lib/class-names';

export type PillTone = 'green' | 'amber' | 'red' | 'gray' | 'blue';

interface PillProps extends ComponentProps<'span'> {
  tone?: PillTone;
  size?: 'md' | 'xs';
  /** Titik status di depan teks (mis. pill SLA). */
  dot?: boolean;
}

/** Atom label status berwarna (.pill di prototipe). */
export function Pill({
  tone = 'gray',
  size = 'md',
  dot = false,
  className,
  children,
  ...rest
}: PillProps) {
  return (
    <span
      className={cx('pill', `p-${tone}`, size === 'xs' && 'xs', className)}
      {...rest}>
      {dot ? <span className="dot" /> : null}
      {children}
    </span>
  );
}
