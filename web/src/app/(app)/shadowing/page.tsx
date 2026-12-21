import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { listeningSetForDay } from "@/lib/listening-items";
import { loadDayProgress } from "@/lib/programme";
import { ShadowingSession } from "./shadowing-session";

export const metadata: Metadata = { title: "Shadowing" };

/** Five natural-length lines from a listening script; the speaker label only picks the voice. */
function pickLines(transcript: string[]): { speaker: string; text: string }[] {
  const parsed = transcript.map((l) => {
    const m = l.match(/^([A-Za-z][A-Za-z ]{0,24}):\s+(.*)$/);
    return m ? { speaker: m[1], text: m[2] } : { speaker: "Narrator", text: l };
  });
  const words = (s: string) => s.trim().split(/\s+/).length;
  const good = parsed.filter((p) => words(p.text) >= 7 && words(p.text) <= 22);
  return (good.length >= 5 ? good : parsed).slice(0, 5);
}

export default async function ShadowingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: programme } = await supabase.from("user_programmes").select("start_date").eq("user_id", user!.id).maybeSingle();
  const day = (await loadDayProgress(supabase, user!.id, programme?.start_date ?? null)).day ?? 1;
  // Shadowing uses a different set from today's listening set, so it is fresh material.
  const set = listeningSetForDay(day + 3);
  const lines = pickLines(set.transcript);

  return (
    <div className="space-y-8">
      <header>
        <p className="eyebrow">Pronunciation · 5 minutes</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">Shadowing</h1>
        <p className="mt-3 max-w-2xl text-[var(--text-muted)]">
          Shadowing means repeating a sentence straight after you hear it, copying the rhythm, stress and tone, not only the words. Do five lines a day.
          Source: &ldquo;{set.title}&rdquo; (original script, not official IELTS audio).
        </p>
      </header>
      <ShadowingSession lines={lines} />
    </div>
  );
}
