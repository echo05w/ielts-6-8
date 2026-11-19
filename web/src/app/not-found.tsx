import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-16">
      <p className="eyebrow">404</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight">Page not found</h1>
      <p className="mt-4 text-[var(--text-muted)]">
        This page does not exist, or your account does not have access to it.
      </p>
      <Link href="/dashboard" className="btn-primary mt-8 self-start">
        Back to dashboard
      </Link>
    </main>
  );
}
