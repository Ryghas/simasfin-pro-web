'use client';

import {useRouter} from 'next/navigation';
import type {ReactNode} from 'react';

/**
 * Baris tabel yang bisa diklik seluruhnya (seperti prototipe). Link sungguhan
 * tetap ada di sel pertama untuk keyboard & pembaca layar.
 */
export function ClickableRow({
  href,
  children,
  testId,
}: {
  href: string;
  children: ReactNode;
  testId?: string;
}) {
  const router = useRouter();
  return (
    <tr
      className="click"
      onClick={(event) => {
        if ((event.target as HTMLElement).closest('a,button,input')) {
          return;
        }
        router.push(href);
      }}
      data-testid={testId}>
      {children}
    </tr>
  );
}
