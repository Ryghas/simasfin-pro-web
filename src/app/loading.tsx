export default function Loading() {
  return (
    <div
      role="status"
      aria-label="Memuat"
      data-testid="app_icon_loading"
      className="flex flex-1 items-center justify-center">
      <span className="size-8 animate-spin rounded-full border-4 border-zinc-200 border-t-zinc-700" />
    </div>
  );
}
