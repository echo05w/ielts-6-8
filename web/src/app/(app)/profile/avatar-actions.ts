"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isPhoto, isValidAvatar, presetId } from "@/lib/avatar";

export type AvatarResult = { ok: boolean; message: string };

/**
 * Saves the signed-in learner's avatar. `value` is null (remove), "preset:<id>", or a small JPEG data address.
 * A photo is only accepted when the learner confirmed they have the right to use it.
 */
export async function saveAvatar(value: string | null, rightsConfirmed: boolean): Promise<AvatarResult> {
  if (value !== null && typeof value !== "string") return { ok: false, message: "Not a valid avatar." };
  if (!isValidAvatar(value)) return { ok: false, message: "That image is not accepted. Choose an avatar or upload a smaller photo." };
  const photo = isPhoto(value);
  if (photo && !rightsConfirmed) return { ok: false, message: "Please confirm you have the right to use this photo." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "Please sign in again." };

  const rightsAt = photo ? new Date().toISOString() : null;
  let { error } = await supabase.from("user_profiles").update({ avatar_url: value, avatar_rights_at: rightsAt }).eq("id", user.id);
  if (error) {
    // Before migration 0020 the rights column does not exist: save the avatar alone.
    ({ error } = await supabase.from("user_profiles").update({ avatar_url: value }).eq("id", user.id));
  }
  if (error) return { ok: false, message: "Could not save your avatar." };

  revalidatePath("/", "layout");
  return { ok: true, message: value === null ? "Avatar removed." : presetId(value) ? "Avatar saved." : "Photo saved." };
}
