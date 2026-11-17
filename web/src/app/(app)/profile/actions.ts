"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type ProfileState = { ok: boolean; message: string };

const USERNAME_RE = /^[a-z0-9_]{3,24}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Updates the signed-in learner's own profile. RLS restricts writes to their row. */
export async function saveProfile(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  const displayName = String(formData.get("display_name") ?? "").trim();
  const username = String(formData.get("username") ?? "").trim().toLowerCase();
  const bio = String(formData.get("bio") ?? "").trim();
  const startDate = String(formData.get("programme_start") ?? "").trim();
  const targetBand = Number(formData.get("target_band") ?? 8);

  if (displayName.length < 1 || displayName.length > 60) {
    return { ok: false, message: "Display name must be 1–60 characters." };
  }
  if (username && !USERNAME_RE.test(username)) {
    return { ok: false, message: "Username: 3–24 letters, numbers or underscores." };
  }
  if (bio.length > 280) return { ok: false, message: "Bio must be 280 characters or fewer." };
  if (startDate && !DATE_RE.test(startDate)) {
    return { ok: false, message: "Start date is not valid." };
  }
  if (!Number.isFinite(targetBand) || targetBand < 5 || targetBand > 9 || (targetBand * 2) % 1 !== 0) {
    return { ok: false, message: "Target band must be between 5 and 9 in steps of 0.5." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "Please sign in again." };

  const { error: profileError } = await supabase
    .from("user_profiles")
    .update({
      display_name: displayName,
      username: username || null,
      bio: bio || null,
      target_band: targetBand,
    })
    .eq("id", user.id);

  if (profileError) {
    const duplicate = profileError.code === "23505";
    return {
      ok: false,
      message: duplicate ? "That username is already taken." : "Could not save your profile.",
    };
  }

  const { error: programmeError } = await supabase
    .from("user_programmes")
    .update({ start_date: startDate || null })
    .eq("user_id", user.id);

  if (programmeError) return { ok: false, message: "Could not save the start date." };

  revalidatePath("/dashboard");
  revalidatePath("/programme");
  revalidatePath("/profile");
  return { ok: true, message: "Saved." };
}
