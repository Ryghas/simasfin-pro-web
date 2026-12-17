import {redirect} from 'next/navigation';

/** Beranda = dashboard. Pengguna tanpa sesi diarahkan ke /login oleh proxy. */
export default function RootPage() {
  redirect('/dashboard');
}
