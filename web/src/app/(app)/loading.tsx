/** Shown inside the app shell while a page's per-user data streams in. */
export default function Loading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading…</span>
      <div className="h-4 w-24 animate-pulse rounded bg-[var(--surface-2)]" />
      <div className="h-9 w-2/3 max-w-md animate-pulse rounded-lg bg-[var(--surface-2)]" />
      <div className="grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="card h-24 animate-pulse" />
        ))}
      </div>
      <div className="card h-64 animate-pulse" />
    </div>
  );
}
