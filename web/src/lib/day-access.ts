import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isDayUnlocked, loadDayProgress, type DayProgress } from "@/lib/programme";

/** Loads the signed-in learner's day progress (for server components). */
export async function currentProgress(): Promise<{ userId: string; progress: DayProgress; startDate: string | null } | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("user_programmes").select("start_date").eq("user_id", user.id).maybeSingle();
  const startDate = data?.start_date ?? null;
  return { userId: user.id, progress: await loadDayProgress(supabase, user.id, startDate), startDate };
}

/** Sends the learner back to their own day when they open a day that is still locked. */
export async function guardDay(day: number): Promise<DayProgress | null> {
  const cur = await currentProgress();
  if (!cur) return null;
  if (!isDayUnlocked(cur.progress, day)) {
    redirect(`/programme/${cur.progress.day ?? cur.progress.frontier}?locked=${day}`);
  }
  return cur.progress;
}

/** For server actions: a message when the day is still locked, otherwise null. */
export async function lockedMessage(supabase: SupabaseClient, userId: string, day: number): Promise<string | null> {
  const { data } = await supabase.from("user_programmes").select("start_date").eq("user_id", userId).maybeSingle();
  const p = await loadDayProgress(supabase, userId, data?.start_date ?? null);
  if (isDayUnlocked(p, day)) return null;
  return `Day ${day} is locked. Finish Day ${p.day ?? p.frontier} first.`;
}
