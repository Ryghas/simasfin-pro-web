import Link from 'next/link';

export default function NotFound() {
  return (
    <main
      data-testid="app_title_not_found"
      className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-2xl font-semibold">Halaman tidak ditemukan</h1>
      <p className="mut">Alamat yang Anda buka tidak tersedia.</p>
      <Link href="/dashboard" data-testid="app_link_home" className="btn btn-p">
        Kembali ke dashboard
      </Link>
    </main>
  );
}
