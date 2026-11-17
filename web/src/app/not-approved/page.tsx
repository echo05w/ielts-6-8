import type { Metadata } from "next";

export const metadata: Metadata = { title: "Access not approved" };

export default function NotApprovedPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-16">
      <p className="eyebrow">Access</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight">This account is not approved</h1>
      <p className="mt-4 text-[var(--text-muted)]">
        IELTS 6 → 8 is a private programme. If you were invited, ask the administrator to add
        the Google account you used to sign in, then try again.
      </p>
      <form action="/auth/signout" method="post" className="mt-8">
        <button type="submit" className="btn-ghost">Sign out</button>
      </form>
    </main>
  );
}
