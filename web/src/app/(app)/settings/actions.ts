"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type ActionResult = { ok: boolean; message: string };

/** Turns sharing of achievements with accepted friends on or off for the signed-in learner. */
export async function setShareAchievements(share: boolean): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "Please sign in again." };

  const { error } = await supabase
    .from("user_privacy_settings")
    .upsert({ user_id: user.id, share_achievements: share }, { onConflict: "user_id" });
  if (error) return { ok: false, message: "Could not save." };

  revalidatePath("/settings");
  return { ok: true, message: share ? "Friends can now see your achievements." : "Your achievements are private." };
}
