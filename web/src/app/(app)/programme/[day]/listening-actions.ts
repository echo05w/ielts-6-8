"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { PROGRAMME_DAYS, syncCurrentDay } from "@/lib/programme";
import { lockedMessage } from "@/lib/day-access";
import { listeningSetForDay, scoreListening } from "@/lib/listening-items";
import { listeningMistakes, saveMistakes } from "@/lib/mistakes";
import { deriveGaps, gapCorrect } from "@/lib/listening-gaps";

export type ActionResult = { ok: boolean; message: string };

function validDay(day: number) {
  return Number.isInteger(day) && day >= 1 && day <= PROGRAMME_DAYS;
}

/** Scores the listening answers on the server and records completion. Refused until the audio exists. */
export async function submitListening(
  day: number,
  answers: Record<string, string>,
  seconds: number,
): Promise<ActionResult> {
  if (!validDay(day)) return { ok: false, message: "Unknown day." };
  const set = listeningSetForDay(day);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "Please sign in again." };
  const locked = await lockedMessage(supabase, user.id, day);
  if (locked) return { ok: false, message: locked };

  const { data: existing } = await supabase
    .from("activity_completions")
    .select("status")
    .eq("user_id", user.id)
    .eq("day_number", day)
    .eq("activity", "listening")
    .maybeSingle();
  if (existing?.status === "completed") {
    return { ok: false, message: "Listening for this day is already submitted." };
  }

  const cleaned: Record<string, string> = {};
  for (const q of set.questions) {
    const v = answers[q.id];
    if (typeof v === "string" && v.length <= 2 && /^\d+$/.test(v) && Number(v) < q.options.length) cleaned[q.id] = v;
  }
  const mcq = scoreListening(set, cleaned);
  // Gap-fill answers (derived from the transcript): free text, checked server-side against the script.
  const gaps = deriveGaps(set.id, set.transcript);
  const gapDetail = gaps.map((g) => {
    const raw = answers[g.id];
    const given = typeof raw === "string" ? raw.trim().slice(0, 40) : "";
    return { id: g.id, given, isCorrect: gapCorrect(given, g) };
  });
  const correct = mcq.correct + gapDetail.filter((g) => g.isCorrect).length;
  const total = mcq.total + gapDetail.length;
  const result = { correct, total, percent: Math.round((correct / total) * 100), detail: [...mcq.detail, ...gapDetail] };

  const { error } = await supabase.from("activity_completions").upsert(
    {
      user_id: user.id,
      day_number: day,
      activity: "listening",
      status: "completed",
      completed_at: new Date().toISOString(),
      duration_seconds: Math.min(Math.max(Math.round(seconds), 0), 4 * 60 * 60),
      score_objective: result.percent,
      details: { set_id: set.id, correct: result.correct, total: result.total, answers: result.detail },
    },
    { onConflict: "user_id,day_number,activity" },
  );
  if (error) return { ok: false, message: "Could not record your listening result." };
  await saveMistakes(supabase, user.id, listeningMistakes(set, cleaned));

  await syncCurrentDay(supabase, user.id);
  revalidatePath("/dashboard");
  revalidatePath(`/programme/${day}`);
  revalidatePath(`/programme/${day}/listening`);
  return { ok: true, message: `Submitted: ${result.correct} of ${result.total} correct.` };
}
