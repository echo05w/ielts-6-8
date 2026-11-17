"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function LoginButton() {
  const [busy, setBusy] = useState(false);

  async function signIn() {
    setBusy(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) {
      setBusy(false);
      window.location.href = "/login?error=oauth";
    }
  }

  return (
    <button type="button" onClick={signIn} disabled={busy} className="btn-primary w-full">
      {busy ? "Redirecting…" : "Continue with Google"}
    </button>
  );
}
