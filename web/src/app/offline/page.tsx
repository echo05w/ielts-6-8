import type { Metadata } from "next";

export const metadata: Metadata = { title: "Offline" };

export default function OfflinePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-16">
      <p className="eyebrow">Offline</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight">You are offline</h1>
      <p className="mt-4 text-[var(--text-muted)]">
        Your saved progress stays on the server. Reconnect to continue your activity. Offline
        study of stored content is not available yet.
      </p>
    </main>
  );
}
