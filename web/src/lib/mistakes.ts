/**
 * Mistake notebook helpers (pure functions plus two small Supabase calls).
 * Used by the website actions (user session) and the Telegram bot (service role): both pass a client and a
 * user id, and every query filters by that user id.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ReadingPassage } from "@/lib/reading-passages";
import type { ListeningSet } from "@/lib/listening-items";

export type NewMistake = { kind: "reading" | "listening" | "writing"; item_id: string; prompt: string; correct: string; explanation: string };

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
    .filter((q) => (q.type === "tfng" ? given[q.id] !== q.answer : !given[q.id] || Number(given[q.id]) !== q.answer))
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

/** Rough error category from the AI's reason text, so the notebook can show which kinds of errors repeat. */
export function errorTag(reason: string): string {
  const r = reason.toLowerCase();
  if (/\barticle|\ba\/an\b|\bthe\b.*(missing|omit|unnecessary)/.test(r)) return "Articles";
  if (/tense|past simple|present perfect|past perfect|future/.test(r)) return "Tenses";
  if (/plural|singular|countable|uncountable/.test(r)) return "Plurals";
  if (/preposition/.test(r)) return "Prepositions";
  if (/agreement|subject-verb|subject verb/.test(r)) return "Agreement";
  if (/spell/.test(r)) return "Spelling";
  if (/collocation|word choice|vocabulary|more precise|formal|informal/.test(r)) return "Word choice";
  if (/linking|cohesi|connector|transition|coheren/.test(r)) return "Linking";
  if (/punctuat|comma|full stop/.test(r)) return "Punctuation";
  return "Grammar";
}

function shortHash(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

/** AI corrections on a submitted essay become rewrite cards in the review notebook. */
export function writingMistakes(corrections: { original: string; suggestion: string; reason: string }[]): NewMistake[] {
  return corrections
    .filter((c) => c.original && c.suggestion && c.original !== c.suggestion)
    .slice(0, 8)
    .map((c) => ({
      kind: "writing" as const,
      item_id: `w:${shortHash(c.original)}`,
      prompt: `[Writing] Rewrite this sentence from your essay correctly: "${c.original}"`,
      correct: c.suggestion,
      explanation: `Error type: ${errorTag(c.reason)}. ${c.reason}`,
    }));
}
