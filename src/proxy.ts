import {NextResponse, type NextRequest} from 'next/server';

import {SESSION_COOKIE} from '@/lib/auth/session-cookie';

/**
 * Cek optimistis: hanya melihat ada/tidaknya cookie sesi. Validasi tanda tangan
 * dan masa berlaku tetap di getCurrentUser() (server), bukan di sini.
 */
export function proxy(request: NextRequest) {
  const hasSession = request.cookies.has(SESSION_COOKIE);
  const {pathname} = request.nextUrl;

  // /login selalu boleh dibuka: cookie yang kedaluwarsa/rusak tetap "ada",
  // jadi mengalihkan /login → /dashboard di sini akan membuat redirect berputar.
  if (!hasSession && pathname !== '/login') {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  if (hasSession && pathname === '/login') {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }
  return NextResponse.next();
}

export const config = {
  // Semua halaman kecuali aset, API, dan halaman status publik.
  matcher: [
    '/((?!api|status|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|ico|webp)$).*)',
  ],
};
