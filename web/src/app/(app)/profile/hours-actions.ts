"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type HoursResult = { ok: boolean; message: string };

/** Saves how long the signed-in learner studies each day: 1 or 2 hours. RLS limits the write to their own row. */
export async function setDailyHours(hours: number): Promise<HoursResult> {
  if (hours !== 1 && hours !== 2) return { ok: false, message: "Choose 1 or 2 hours." };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "Please sign in again." };

  const { data, error } = await supabase.from("user_programmes").update({ daily_hours: hours }).eq("user_id", user.id).select("user_id");
  if (error) return { ok: false, message: "Could not save. The database update (migration 0021) may not be applied yet." };
  if (!data || data.length === 0) {
    const { error: insertError } = await supabase.from("user_programmes").insert({ user_id: user.id, daily_hours: hours });
    if (insertError) return { ok: false, message: "Could not save your choice." };
  }
  revalidatePath("/", "layout");
  return { ok: true, message: hours === 1 ? "1 hour a day." : "2 hours a day." };
}
