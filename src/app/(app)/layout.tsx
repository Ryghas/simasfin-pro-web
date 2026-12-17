import {Suspense} from 'react';

import {getCurrentUser} from '@/features/auth/queries';
import {buildNav} from '@/features/navigation/nav';
import {getWorkCounts} from '@/features/pekerjaan/queries';

import {Sidebar} from './_components/sidebar';
import {Topbar} from './_components/topbar';
import {ShellProvider} from './_components/use-shell';

// VIEWMODEL server — sidebar & topbar butuh sesi (cookie), jadi masing-masing
// di balik Suspense. Isi halaman ({children}) tidak ikut menunggu sesi.
async function ShellSidebar() {
  const user = await getCurrentUser();
  return <Sidebar groups={buildNav(user.role, getWorkCounts(user))} />;
}

async function ShellTopbar() {
  const user = await getCurrentUser();
  return <Topbar user={user} />;
}

function SidebarSkeleton() {
  return (
    <aside id="sidebar" aria-busy="true">
      <div className="logo">
        <div className="mk">SP</div>
      </div>
    </aside>
  );
}

function TopbarSkeleton() {
  return <header id="topbar" aria-busy="true" />;
}

export default function AppLayout({children}: LayoutProps<'/'>) {
  return (
    <ShellProvider>
      <a className="skip" href="#content">
        Lewati ke konten
      </a>
      <div id="app">
        <Suspense fallback={<SidebarSkeleton />}>
          <ShellSidebar />
        </Suspense>
        <div id="main">
          <Suspense fallback={<TopbarSkeleton />}>
            <ShellTopbar />
          </Suspense>
          <main id="content" tabIndex={-1}>
            {children}
          </main>
        </div>
      </div>
    </ShellProvider>
  );
}
