/**
 * Mistake notebook helpers (pure functions plus two small Supabase calls).
 * Used by the website actions (user session) and the Telegram bot (service role): both pass a client and a
 * user id, and every query filters by that user id.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ReadingPassage } from "@/lib/reading-passages";
import type { ListeningSet } from "@/lib/listening-items";

export type NewMistake = { kind: "reading" | "listening"; item_id: string; prompt: string; correct: string; explanation: string };

export const INTERVALS = [1, 2, 4, 8, 16, 32];

/** Next interval after a review: right answers climb the ladder, wrong ones start again at 1 day. */
export function nextInterval(current: number, gotIt: boolean): { days: number; mastered: boolean } {
  if (!gotIt) return { days: 1, mastered: false };
  const next = INTERVALS.find((d) => d > current) ?? 32;
  return { days: next, mastered: current >= 32 };
}

/** Wrong answers in a reading submission. `given` is the answers map used for scoring (tfng text or option index). */
export function readingMistakes(p: ReadingPassage, given: Record<string, string>): NewMistake[] {
  return p.questions
    .filter((q) => (q.type === "tfng" ? given[q.id] !== q.answer : given[q.id] === undefined || Number(given[q.id]) !== q.answer))
    .map((q) => ({
      kind: "reading" as const,
      item_id: `${p.id}:${q.id}`,
      prompt: `[Reading: ${p.title}] ${q.text}` + (q.type === "mcq" ? " Options: " + q.options.join(" / ") : " (True / False / Not given)"),
      correct: q.type === "tfng" ? q.answer : q.options[q.answer],
      explanation: q.explanation,
    }));
}

export function listeningMistakes(s: ListeningSet, given: Record<string, string>): NewMistake[] {
  return s.questions
    .filter((q) => given[q.id] !== String(q.answer))
    .map((q) => ({
      kind: "listening" as const,
      item_id: `${s.id}:${q.id}`,
      prompt: `[Listening: ${s.title}] ${q.text} Options: ${q.options.join(" / ")}`,
      correct: q.options[q.answer],
      explanation: q.explanation,
    }));
}

/** Saves wrong answers. A repeated mistake goes back to "due tomorrow". Errors are ignored (the notebook is a bonus). */
export async function saveMistakes(db: SupabaseClient, userId: string, items: NewMistake[]): Promise<void> {
  if (items.length === 0) return;
  const rows = items.map((m) => ({
    user_id: userId,
    kind: m.kind,
    item_id: m.item_id.slice(0, 120),
    prompt: m.prompt.slice(0, 600),
    correct: m.correct.slice(0, 300),
    explanation: m.explanation.slice(0, 600),
    due_at: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
    interval_days: 1,
    mastered: false,
  }));
  await db.from("mistakes").upsert(rows, { onConflict: "user_id,kind,item_id" });
}

export async function gradeMistake(db: SupabaseClient, userId: string, id: string, gotIt: boolean): Promise<boolean> {
  const { data } = await db.from("mistakes").select("interval_days, reps").eq("id", id).eq("user_id", userId).maybeSingle();
  if (!data) return false;
  const n = nextInterval(data.interval_days, gotIt);
  const { error } = await db
    .from("mistakes")
    .update({
      interval_days: n.days,
      mastered: n.mastered,
      reps: gotIt ? data.reps + 1 : 0,
      due_at: new Date(Date.now() + n.days * 24 * 3600 * 1000).toISOString(),
    })
    .eq("id", id)
    .eq("user_id", userId);
  return !error;
}
