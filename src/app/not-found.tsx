import {ButtonLink} from '@/components/atoms/button';

export default function NotFound() {
  return (
    <main
      data-testid="app_title_not_found"
      className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-2xl font-semibold">Halaman tidak ditemukan</h1>
      <p className="mut">Alamat yang Anda buka tidak tersedia.</p>
      <ButtonLink href="/dashboard" data-testid="app_link_home">
        Kembali ke dashboard
      </ButtonLink>
    </main>
  );
}
