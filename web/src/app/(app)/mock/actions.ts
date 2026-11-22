"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { scoreMock } from "@/lib/mock";
import { listeningMistakes, readingMistakes, saveMistakes } from "@/lib/mistakes";

export type MockResult =
  | { ok: true; readingBand: number; listeningBand: number; low: number; high: number; rc: number; rt: number; lc: number; lt: number }
  | { ok: false; message: string };

/** Scores a mock on the server (answer keys never reach the browser) and saves the attempt. */
export async function submitMock(n: number, answers: Record<string, string>, seconds: number): Promise<MockResult> {
  if (!Number.isInteger(n) || n < 0 || n > 1000) return { ok: false, message: "Unknown mock." };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "Please sign in again." };

  // Only the next unused mock number (or a repeat of an earlier one) may be submitted.
  const { count, error: countError } = await supabase.from("mock_attempts").select("id", { count: "exact", head: true }).eq("user_id", user.id);
  if (countError) return { ok: false, message: "The mock test needs a database update first (migration 0017, owner step)." };
  if (n > (count ?? 0)) return { ok: false, message: "That mock is not available yet." };

  const clean: Record<string, string> = {};
  for (const [k, v] of Object.entries(answers ?? {})) {
    if (typeof v === "string" && k.length <= 80 && v.length <= 12) clean[k] = v;
  }
  const r = scoreMock(n, clean);
  const { error } = await supabase.from("mock_attempts").insert({
    user_id: user.id,
    attempt_index: n,
    reading_correct: r.rc,
    reading_total: r.rt,
    listening_correct: r.lc,
    listening_total: r.lt,
    reading_band: r.readingBand,
    listening_band: r.listeningBand,
    band_low: r.range.low,
    band_high: r.range.high,
    duration_seconds: Math.min(Math.max(Math.round(seconds), 0), 4 * 3600),
  });
  if (error) return { ok: false, message: "Could not save your mock result." };

  // Wrong answers go to the mistake notebook like daily practice does.
  for (const w of r.wrongReading) await saveMistakes(supabase, user.id, readingMistakes(w.passage, w.given));
  for (const w of r.wrongListening) await saveMistakes(supabase, user.id, listeningMistakes(w.set, w.given));

  revalidatePath("/mock");
  revalidatePath("/progress");
  return { ok: true, readingBand: r.readingBand, listeningBand: r.listeningBand, low: r.range.low, high: r.range.high, rc: r.rc, rt: r.rt, lc: r.lc, lt: r.lt };
}
