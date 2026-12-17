export default function Loading() {
  return (
    <div
      role="status"
      aria-label="Memuat"
      data-testid="app_icon_loading"
      className="flex min-h-[40vh] items-center justify-center">
      <span className="size-8 animate-spin rounded-full border-4 border-[var(--line)] border-t-[var(--red-d)]" />
    </div>
  );
}
