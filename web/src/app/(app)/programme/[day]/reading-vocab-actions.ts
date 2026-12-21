"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { PROGRAMME_DAYS, syncCurrentDay } from "@/lib/programme";
import { lockedMessage } from "@/lib/day-access";
import { passageForDay, scoreReading } from "@/lib/reading-passages";
import { VOCABULARY, wordsForDay } from "@/lib/vocabulary-items";
import { readingMistakes, saveMistakes } from "@/lib/mistakes";

export type ActionResult = { ok: boolean; message: string };

function validDay(day: number) {
  return Number.isInteger(day) && day >= 1 && day <= PROGRAMME_DAYS;
}

async function currentUserId() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, userId: user?.id ?? null };
}

/**
 * Scores the reading answers on the server (the answer key never leaves the server before submission)
 * and records completion with the objective score.
 */
export async function submitReading(
  day: number,
  answers: Record<string, string>,
  seconds: number,
): Promise<ActionResult> {
  if (!validDay(day)) return { ok: false, message: "Unknown day." };
  const passage = passageForDay(day);
  const { supabase, userId } = await currentUserId();
  if (!userId) return { ok: false, message: "Please sign in again." };
  const locked = await lockedMessage(supabase, userId, day);
  if (locked) return { ok: false, message: locked };

  const { data: existing } = await supabase
    .from("activity_completions")
    .select("status")
    .eq("user_id", userId)
    .eq("day_number", day)
    .eq("activity", "reading")
    .maybeSingle();
  if (existing?.status === "completed") {
    return { ok: false, message: "Reading for this day is already submitted." };
  }

  const cleaned: Record<string, string> = {};
  for (const q of passage.questions) {
    const v = answers[q.id];
    if (typeof v === "string" && v.length <= 12) cleaned[q.id] = v;
  }
  const result = scoreReading(passage, cleaned);

  const now = new Date().toISOString();
  const { error } = await supabase.from("activity_completions").upsert(
    {
      user_id: userId,
      day_number: day,
      activity: "reading",
      status: "completed",
      completed_at: now,
      duration_seconds: Math.min(Math.max(Math.round(seconds), 0), 4 * 60 * 60),
      score_objective: result.percent,
      details: {
        passage_id: passage.id,
        correct: result.correct,
        total: result.total,
        answers: result.detail,
      },
    },
    { onConflict: "user_id,day_number,activity" },
  );
  if (error) return { ok: false, message: "Could not record your reading result." };
  await saveMistakes(supabase, userId, readingMistakes(passage, cleaned));

  await syncCurrentDay(supabase, userId);
  revalidatePath("/dashboard");
  revalidatePath(`/programme/${day}`);
  revalidatePath(`/programme/${day}/reading`);
  return { ok: true, message: `Submitted: ${result.correct} of ${result.total} correct.` };
}

/** Sets a word's status to learned or difficult for the signed-in learner. */
export async function setVocabStatus(wordId: string, status: "learned" | "difficult"): Promise<ActionResult> {
  if (!wordsKnown(wordId)) return { ok: false, message: "Unknown word." };
  const { supabase, userId } = await currentUserId();
  if (!userId) return { ok: false, message: "Please sign in again." };

  const { error } = await supabase.from("user_vocabulary").upsert(
    { user_id: userId, word_id: wordId, status, updated_at: new Date().toISOString() },
    { onConflict: "user_id,word_id" },
  );
  if (error) return { ok: false, message: "Could not save the word status." };
  return { ok: true, message: "Saved" };
}

/** Completes the day's vocabulary only when every word for that day has been rated. */
export async function completeVocabulary(day: number, seconds: number): Promise<ActionResult> {
  if (!validDay(day)) return { ok: false, message: "Unknown day." };
  const words = wordsForDay(day);
  const { supabase, userId } = await currentUserId();
  if (!userId) return { ok: false, message: "Please sign in again." };
  const locked = await lockedMessage(supabase, userId, day);
  if (locked) return { ok: false, message: locked };

  const { data: rows } = await supabase
    .from("user_vocabulary")
    .select("word_id, status")
    .eq("user_id", userId)
    .in("word_id", words.map((w) => w.id));

  const rated = new Set((rows ?? []).filter((r) => r.status !== "new").map((r) => r.word_id));
  const missing = words.filter((w) => !rated.has(w.id));
  if (missing.length > 0) {
    return { ok: false, message: `Mark all five words first (${missing.length} left).` };
  }

  const { error } = await supabase.from("activity_completions").upsert(
    {
      user_id: userId,
      day_number: day,
      activity: "vocabulary",
      status: "completed",
      completed_at: new Date().toISOString(),
      duration_seconds: Math.min(Math.max(Math.round(seconds), 0), 4 * 60 * 60),
      details: { word_ids: words.map((w) => w.id) },
    },
    { onConflict: "user_id,day_number,activity" },
  );
  if (error) return { ok: false, message: "Could not record completion." };

  await syncCurrentDay(supabase, userId);
  revalidatePath("/dashboard");
  revalidatePath(`/programme/${day}`);
  revalidatePath(`/programme/${day}/vocabulary`);
  return { ok: true, message: "Vocabulary completed." };
}

function wordsKnown(id: string) {
  return VOCABULARY.some((w) => w.id === id);
}
