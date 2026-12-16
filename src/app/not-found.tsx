import Link from 'next/link';

export default function NotFound() {
  return (
    <main
      data-testid="app_title_not_found"
      className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-2xl font-semibold">Halaman tidak ditemukan</h1>
      <p className="text-zinc-600">Alamat yang Anda buka tidak tersedia.</p>
      <Link
        href="/"
        data-testid="app_link_home"
        className="text-sm font-medium text-zinc-900 underline underline-offset-4">
        Kembali ke beranda
      </Link>
    </main>
  );
}
