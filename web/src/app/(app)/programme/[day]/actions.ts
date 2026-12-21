"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { PROGRAMME_DAYS, syncCurrentDay } from "@/lib/programme";
import { lockedMessage } from "@/lib/day-access";
import { countWords, promptForDay, taskForDay } from "@/lib/writing-prompts";

export type ActionResult = { ok: boolean; message: string };

const ACTIVITY_KEYS = ["listening", "reading", "writing", "speaking", "vocabulary"] as const;
type ActivityKey = (typeof ACTIVITY_KEYS)[number];
const MAX_WORDS = 3000;
const MAX_SECONDS = 4 * 60 * 60;

function validDay(day: number) {
  return Number.isInteger(day) && day >= 1 && day <= PROGRAMME_DAYS;
}

function validActivity(a: string): a is ActivityKey {
  return (ACTIVITY_KEYS as readonly string[]).includes(a);
}

function clampSeconds(n: number) {
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(Math.round(n), MAX_SECONDS);
}

async function currentUserId() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, userId: user?.id ?? null };
}

/** Records that an activity was started. Never marks it complete. */
export async function startActivity(day: number, activity: string): Promise<ActionResult> {
  if (!validDay(day) || !validActivity(activity)) return { ok: false, message: "Unknown activity." };
  const { supabase, userId } = await currentUserId();
  if (!userId) return { ok: false, message: "Please sign in again." };
  const locked = await lockedMessage(supabase, userId, day);
  if (locked) return { ok: false, message: locked };

  const { error } = await supabase.from("activity_completions").upsert(
    { user_id: userId, day_number: day, activity, status: "in_progress" },
    { onConflict: "user_id,day_number,activity", ignoreDuplicates: true },
  );
  if (error) return { ok: false, message: "Could not start the activity." };
  return { ok: true, message: "Started." };
}

/**
 * Explicit completion of an activity that has real content (writing, or a speaking
 * task the learner completes and self-reports). Duration is the time the learner spent.
 */
export async function completeActivity(
  day: number,
  activity: string,
  seconds: number,
): Promise<ActionResult> {
  if (!validDay(day) || !validActivity(activity)) return { ok: false, message: "Unknown activity." };
  if (activity === "writing") {
    return { ok: false, message: "Writing is completed by submitting the task." };
  }
  const { supabase, userId } = await currentUserId();
  if (!userId) return { ok: false, message: "Please sign in again." };
  const locked = await lockedMessage(supabase, userId, day);
  if (locked) return { ok: false, message: locked };

  const { error } = await supabase.from("activity_completions").upsert(
    {
      user_id: userId,
      day_number: day,
      activity,
      status: "completed",
      completed_at: new Date().toISOString(),
      duration_seconds: clampSeconds(seconds),
    },
    { onConflict: "user_id,day_number,activity" },
  );
  if (error) return { ok: false, message: "Could not record completion." };
  await syncCurrentDay(supabase, userId);
  revalidatePath("/dashboard");
  revalidatePath(`/programme/${day}`);
  return { ok: true, message: "Completed." };
}

/** Saves the writing draft. Creates it on first save; autosave calls this repeatedly. */
export async function saveWritingDraft(
  day: number,
  body: string,
  seconds: number,
): Promise<ActionResult> {
  if (!validDay(day)) return { ok: false, message: "Unknown day." };
  const task = taskForDay(day);
  const prompt = promptForDay(day, task);
  const text = body.slice(0, MAX_WORDS * 12);
  const words = countWords(text);
  if (words > MAX_WORDS) return { ok: false, message: "Draft is too long." };

  const { supabase, userId } = await currentUserId();
  if (!userId) return { ok: false, message: "Please sign in again." };
  const locked = await lockedMessage(supabase, userId, day);
  if (locked) return { ok: false, message: locked };

  const { data: existing } = await supabase
    .from("writing_submissions")
    .select("id, time_spent_seconds")
    .eq("user_id", userId)
    .eq("day_number", day)
    .eq("task_type", task)
    .eq("status", "draft")
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("writing_submissions")
      .update({
        body: text,
        word_count: words,
        time_spent_seconds: clampSeconds(seconds),
      })
      .eq("id", existing.id);
    if (error) return { ok: false, message: "Could not save the draft." };
  } else {
    const { error } = await supabase.from("writing_submissions").insert({
      user_id: userId,
      day_number: day,
      task_type: task,
      prompt: prompt.prompt,
      prompt_source: prompt.source,
      prompt_id: prompt.id,
      body: text,
      word_count: words,
      time_spent_seconds: clampSeconds(seconds),
      status: "draft",
    });
    if (error) return { ok: false, message: "Could not save the draft." };
  }
  return { ok: true, message: "Saved" };
}

/** Submits the writing task. Requires the IELTS minimum word count for the task. */
export async function submitWriting(
  day: number,
  body: string,
  seconds: number,
): Promise<ActionResult> {
  if (!validDay(day)) return { ok: false, message: "Unknown day." };
  const task = taskForDay(day);
  const prompt = promptForDay(day, task);
  const text = body.slice(0, MAX_WORDS * 12);
  const words = countWords(text);

  if (words < prompt.minWords) {
    return {
      ok: false,
      message: `Write at least ${prompt.minWords} words to submit (you have ${words}).`,
    };
  }
  if (words > MAX_WORDS) return { ok: false, message: "Your answer is too long." };

  const { supabase, userId } = await currentUserId();
  if (!userId) return { ok: false, message: "Please sign in again." };
  const locked = await lockedMessage(supabase, userId, day);
  if (locked) return { ok: false, message: locked };

  const now = new Date().toISOString();
  const { data: draft } = await supabase
    .from("writing_submissions")
    .select("id")
    .eq("user_id", userId)
    .eq("day_number", day)
    .eq("task_type", task)
    .eq("status", "draft")
    .maybeSingle();

  const row = {
    body: text,
    word_count: words,
    time_spent_seconds: clampSeconds(seconds),
    status: "submitted" as const,
    submitted_at: now,
  };

  if (draft) {
    const { error } = await supabase.from("writing_submissions").update(row).eq("id", draft.id);
    if (error) return { ok: false, message: "Could not submit." };
  } else {
    const { error } = await supabase.from("writing_submissions").insert({
      ...row,
      user_id: userId,
      day_number: day,
      task_type: task,
      prompt: prompt.prompt,
      prompt_source: prompt.source,
      prompt_id: prompt.id,
    });
    if (error) return { ok: false, message: "Could not submit." };
  }

  const { error: completionError } = await supabase.from("activity_completions").upsert(
    {
      user_id: userId,
      day_number: day,
      activity: "writing",
      status: "completed",
      completed_at: now,
      duration_seconds: clampSeconds(seconds),
    },
    { onConflict: "user_id,day_number,activity" },
  );
  if (completionError) return { ok: false, message: "Submitted, but completion could not be recorded." };

  await syncCurrentDay(supabase, userId);
  revalidatePath("/dashboard");
  revalidatePath(`/programme/${day}`);
  revalidatePath(`/programme/${day}/writing`);
  return { ok: true, message: "Submitted. Your attempt is saved in your history." };
}
