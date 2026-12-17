import Link from 'next/link';

export interface SegmentItem {
  key: string;
  label: string;
  count?: number;
  href: string;
}

/** Tab ringkas berbasis link (.seg di prototipe); state tab ada di URL. */
export function Segmented({
  items,
  active,
  label,
  testId,
}: {
  items: SegmentItem[];
  active: string;
  label: string;
  testId?: string;
}) {
  return (
    <nav className="seg mb-3" aria-label={label} data-testid={testId}>
      {items.map((item) => (
        <Link
          key={item.key}
          href={item.href}
          className={item.key === active ? 'on' : undefined}
          aria-current={item.key === active ? 'page' : undefined}
          scroll={false}>
          {item.label}
          {item.count === undefined ? null : (
            <span className="n">{item.count}</span>
          )}
        </Link>
      ))}
    </nav>
  );
}
