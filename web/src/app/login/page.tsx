import type { Metadata } from "next";
import { LoginButton } from "./login-button";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-16">
      <p className="eyebrow">Private membership</p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight">IELTS 6 → 8</h1>
      <p className="mt-4 text-[var(--text-muted)]">
        A structured six-month programme for Academic IELTS. Sign in with the Google account
        your administrator approved.
      </p>
      <div className="card mt-8 p-6">
        <LoginButton />
        {error ? (
          <p className="mt-4 text-sm text-[var(--danger)]">
            Sign-in did not complete. Please try again.
          </p>
        ) : null}
        <p className="mt-4 text-xs text-[var(--text-faint)]">
          Access is by invitation only. Accounts that are not approved cannot be created.
        </p>
      </div>
    </main>
  );
}
