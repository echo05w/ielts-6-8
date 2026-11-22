"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { PROGRAMME_DAYS } from "@/lib/programme";
import { promptForDay, taskForDay, countWords } from "@/lib/writing-prompts";
import { cueForDay } from "@/lib/speaking-prompts";
import { wordsForDay } from "@/lib/vocabulary-items";
import { AiError, aiConfigured, generateJson } from "@/lib/ai/gemini";
import { saveMistakes, writingMistakes } from "@/lib/mistakes";
import {
  AI_DAILY_LIMIT,
  SPEAKING_MAX_CHARS,
  SPEAKING_MIN_WORDS,
  SPEAKING_SCHEMA,
  VOCABULARY_SCHEMA,
  WRITING_SCHEMA,
  speakingPrompt,
  validateSpeaking,
  validateVocabulary,
  validateWriting,
  vocabularyPrompt,
  writingPrompt,
  type SpeakingAiFeedback,
  type VocabularyAiHelp,
  type WritingAiFeedback,
} from "@/lib/ai/feedback";

export type AiResult<T> = { ok: true; feedback: T; cached: boolean } | { ok: false; message: string };

function validDay(day: number) {
  return Number.isInteger(day) && day >= 1 && day <= PROGRAMME_DAYS;
}

/** Signed-in learner, plus a check of the rolling 24-hour request limit. */
async function prepare() {
  if (!aiConfigured()) return { error: "AI feedback is not switched on for this site yet." } as const;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Please sign in again." } as const;

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count, error } = await supabase
    .from("ai_feedback")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .gte("created_at", since);
  if (error) return { error: "AI feedback needs database migration 0013 (owner: run it in Supabase)." } as const;
  if ((count ?? 0) >= AI_DAILY_LIMIT) {
    return { error: `You have used today's ${AI_DAILY_LIMIT} AI requests. Please try again tomorrow.` } as const;
  }
  return { supabase, userId: user.id } as const;
}

function failure(e: unknown): { ok: false; message: string } {
  if (e instanceof AiError) return { ok: false, message: e.message };
  console.error("AI feedback failed", e instanceof Error ? e.name : typeof e);
  return { ok: false, message: "Something went wrong while getting AI feedback. Please try again." };
}

/** AI feedback on the latest submitted answer for this day's writing task (one saved result per submission). */
export async function requestWritingFeedback(day: number): Promise<AiResult<WritingAiFeedback>> {
  if (!validDay(day)) return { ok: false, message: "Unknown day." };
  const ctx = await prepare();
  if ("error" in ctx) return { ok: false, message: ctx.error as string };
  const { supabase, userId } = ctx;

  const task = taskForDay(day);
  const { data: sub } = await supabase
    .from("writing_submissions")
    .select("id, body")
    .eq("user_id", userId)
    .eq("day_number", day)
    .eq("task_type", task)
    .eq("status", "submitted")
    .order("submitted_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!sub?.body) return { ok: false, message: "Submit your answer first, then ask for AI feedback." };
  if (countWords(sub.body) < 20) return { ok: false, message: "The answer is too short for useful feedback." };

  const { data: saved } = await supabase
    .from("ai_feedback")
    .select("output")
    .eq("user_id", userId)
    .eq("kind", "writing")
    .eq("ref_id", sub.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const cachedFeedback = saved ? validateWriting(saved.output) : null;
  if (cachedFeedback) return { ok: true, feedback: cachedFeedback, cached: true };

  try {
    const prompt = promptForDay(day, task);
    const { system, input } = writingPrompt(task, prompt.prompt, sub.body.slice(0, 12000), prompt.minWords);
    const { value, model } = await generateJson({ system, input, schema: WRITING_SCHEMA, maxOutputTokens: 3000 });
    const feedback = validateWriting(value);
    if (!feedback) return { ok: false, message: "The AI answer was incomplete. Please try again." };
    const raw = value as Record<string, unknown>;
    await supabase.from("ai_feedback").insert({
      user_id: userId,
      kind: "writing",
      day_number: day,
      ref_id: sub.id,
      model,
      output: { ...raw, band_low: feedback.bandLow, band_high: feedback.bandHigh },
    });
    // Corrections become rewrite cards in the mistake notebook (spaced review).
    await saveMistakes(supabase, userId, writingMistakes(feedback.corrections));
    revalidatePath(`/programme/${day}/writing`);
    return { ok: true, feedback, cached: false };
  } catch (e) {
    return failure(e);
  }
}

/** AI comments on typed speaking notes for this day's cue card. The notes themselves are not stored. */
export async function requestSpeakingFeedback(day: number, notes: string): Promise<AiResult<SpeakingAiFeedback>> {
  if (!validDay(day)) return { ok: false, message: "Unknown day." };
  const text = typeof notes === "string" ? notes.trim().slice(0, SPEAKING_MAX_CHARS) : "";
  if (countWords(text) < SPEAKING_MIN_WORDS) {
    return { ok: false, message: `Write at least ${SPEAKING_MIN_WORDS} words of what you said.` };
  }
  const ctx = await prepare();
  if ("error" in ctx) return { ok: false, message: ctx.error as string };
  const { supabase, userId } = ctx;

  try {
    const cue = cueForDay(day);
    const { system, input } = speakingPrompt(cue.topic, cue.points, text);
    const { value, model } = await generateJson({ system, input, schema: SPEAKING_SCHEMA, maxOutputTokens: 2000 });
    const feedback = validateSpeaking(value);
    if (!feedback) return { ok: false, message: "The AI answer was incomplete. Please try again." };
    await supabase.from("ai_feedback").insert({
      user_id: userId,
      kind: "speaking",
      day_number: day,
      ref_id: cue.id.slice(0, 64),
      model,
      output: value as Record<string, unknown>,
    });
    return { ok: true, feedback, cached: false };
  } catch (e) {
    return failure(e);
  }
}

/** Extra examples and a gap-fill check for the day's five words (one saved result per learner per day). */
export async function requestVocabularyHelp(day: number): Promise<AiResult<VocabularyAiHelp>> {
  if (!validDay(day)) return { ok: false, message: "Unknown day." };
  const words = wordsForDay(day);
  const ctx = await prepare();
  if ("error" in ctx) return { ok: false, message: ctx.error as string };
  const { supabase, userId } = ctx;

  const ref = `day-${day}`;
  const { data: saved } = await supabase
    .from("ai_feedback")
    .select("output")
    .eq("user_id", userId)
    .eq("kind", "vocabulary")
    .eq("ref_id", ref)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const cachedHelp = saved ? validateVocabulary(saved.output, words) : null;
  if (cachedHelp) return { ok: true, feedback: cachedHelp, cached: true };

  try {
    const { system, input } = vocabularyPrompt(words);
    const { value, model } = await generateJson({ system, input, schema: VOCABULARY_SCHEMA, maxOutputTokens: 2000 });
    const help = validateVocabulary(value, words);
    if (!help) return { ok: false, message: "The AI answer was incomplete. Please try again." };
    await supabase.from("ai_feedback").insert({
      user_id: userId,
      kind: "vocabulary",
      day_number: day,
      ref_id: ref,
      model,
      output: value as Record<string, unknown>,
    });
    return { ok: true, feedback: help, cached: false };
  } catch (e) {
    return failure(e);
  }
}
