'use client';

import Link from 'next/link';
import {usePathname, useRouter} from 'next/navigation';
import {useState, type ComponentType} from 'react';

import {
  ChartIcon,
  ChevronIcon,
  DashIcon,
  DocIcon,
  GearIcon,
  InboxIcon,
} from '@/components/atoms/icons';
import {
  activeGroupId,
  type NavGroup,
  type NavIcon,
} from '@/features/navigation/nav';
import {buildTestId} from '@/lib/test-id';

import {useShell} from './use-shell';

const ICONS: Record<NavIcon, ComponentType> = {
  dash: DashIcon,
  inbox: InboxIcon,
  doc: DocIcon,
  chart: ChartIcon,
  gear: GearIcon,
};

const PAGE = 'shell';

/** Grup yang terbuka saat pertama kali, sama dengan bawaan prototipe. */
const DEFAULT_OPEN: Record<string, boolean> = {
  kerja: true,
  peng: true,
  lap: true,
  set: false,
};

export function Sidebar({groups}: {groups: NavGroup[]}) {
  const pathname = usePathname();
  const router = useRouter();
  const {collapsed, isMobile, closeMobileNav} = useShell();
  const [open, setOpen] = useState(DEFAULT_OPEN);
  const current = activeGroupId(groups, pathname);

  function toggleGroup(group: NavGroup) {
    // Rail ciut (desktop): klik ikon grup langsung membuka menu pertamanya.
    if (collapsed && !isMobile) {
      const first = group.items[0];
      if (first) {
        router.push(first.href);
      }
      return;
    }
    setOpen((state) => ({...state, [group.id]: !isOpen(group, state)}));
  }

  function isOpen(group: NavGroup, state = open) {
    return state[group.id] ?? current === group.id;
  }

  return (
    <aside id="sidebar" data-testid={buildTestId(PAGE, 'nav', 'sidebar')}>
      <div className="logo">
        <div className="mk">SP</div>
        <div>
          <div className="t2">
            SimasFin <span style={{color: 'var(--red-d)'}}>PRO</span>
          </div>
        </div>
      </div>
      <nav aria-label="Menu utama">
        {groups.map((group) => {
          const Icon = ICONS[group.icon];
          if (group.href) {
            const active = pathname === group.href;
            return (
              <Link
                key={group.id}
                href={group.href}
                className={`nav-h ${active ? 'open' : ''}`}
                title={group.label}
                aria-current={active ? 'page' : undefined}
                onClick={closeMobileNav}
                data-testid={buildTestId(PAGE, 'link', `nav_${group.id}`)}>
                <Icon />
                <span>{group.label}</span>
              </Link>
            );
          }
          const expanded = isOpen(group) || current === group.id;
          return (
            <div key={group.id}>
              <button
                type="button"
                className={`nav-h ${expanded || current === group.id ? 'open' : ''}`}
                title={group.label}
                aria-expanded={expanded}
                onClick={() => toggleGroup(group)}
                data-testid={buildTestId(PAGE, 'button', `nav_${group.id}`)}>
                <Icon />
                <span>{group.label}</span>
                <ChevronIcon />
              </button>
              {expanded ? (
                <div className="nav-sub">
                  {group.items.map((item) => {
                    const active =
                      pathname === item.href ||
                      pathname.startsWith(`${item.href}/`);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={active ? 'active' : undefined}
                        aria-current={active ? 'page' : undefined}
                        onClick={closeMobileNav}
                        data-testid={buildTestId(
                          PAGE,
                          'link',
                          `nav_${item.href}`,
                        )}>
                        {item.label}
                        {item.count ? (
                          <span
                            className="cnt"
                            aria-label={`${item.count} kasus`}>
                            {item.count}
                          </span>
                        ) : null}
                      </Link>
                    );
                  })}
                </div>
              ) : null}
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
