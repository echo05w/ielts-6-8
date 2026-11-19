"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

/** Turns the friends-only leaderboard on or off for the signed-in learner. */
export async function setLeaderboardOptIn(optIn: boolean): Promise<{ ok: boolean; message: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "Please sign in again." };

  const { error } = await supabase
    .from("user_privacy_settings")
    .update({ leaderboard_opt_in: optIn })
    .eq("user_id", user.id);
  if (error) return { ok: false, message: "Could not save your choice." };

  revalidatePath("/leaderboard");
  return { ok: true, message: optIn ? "You are now on the friends leaderboard." : "You have left the leaderboard." };
}
