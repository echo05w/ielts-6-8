"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { PRIVACY_FIELDS, type PrivacyField } from "./privacy-fields";

export type PrivacyResult = { ok: boolean; message: string };

/** Turns one "what friends see" flag on or off for the signed-in learner (RLS: own row only). */
export async function setPrivacyFlag(field: PrivacyField, value: boolean): Promise<PrivacyResult> {
  const meta = PRIVACY_FIELDS.find((f) => f.field === field);
  if (!meta || typeof value !== "boolean") return { ok: false, message: "Unknown setting." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "Please sign in again." };

  const { error } = await supabase
    .from("user_privacy_settings")
    .upsert({ user_id: user.id, [field]: value }, { onConflict: "user_id" });
  if (error) {
    // Column missing means migration 0012 has not been applied yet.
    return {
      ok: false,
      message: /column/i.test(error.message) ? "This setting needs a database update first (migration 0012)." : "Could not save.",
    };
  }

  revalidatePath("/profile");
  revalidatePath("/friends");
  return { ok: true, message: `${meta.label}: ${value ? "shown to friends" : "hidden from friends"}.` };
}
