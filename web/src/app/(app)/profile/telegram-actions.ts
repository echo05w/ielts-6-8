"use server";

import { randomInt } from "node:crypto";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function newCode(): string {
  return Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
}

/** Creates a one-time code (valid 15 minutes) that the learner sends to the Telegram bot. */
export async function createTelegramCode(): Promise<{ ok: boolean; code?: string; message: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "Please sign in again." };

  // Remove this learner's older codes, then insert a fresh one.
  await supabase.from("telegram_link_codes").delete().eq("user_id", user.id);
  const code = newCode();
  const { error } = await supabase.from("telegram_link_codes").insert({ code, user_id: user.id });
  if (error) {
    return {
      ok: false,
      message: /relation|does not exist|schema cache/i.test(error.message)
        ? "Telegram needs a database update first (migration 0015)."
        : "Could not create a code. Try again.",
    };
  }
  return { ok: true, code, message: "Code created." };
}

export async function unlinkTelegram(): Promise<{ ok: boolean; message: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "Please sign in again." };
  const { error } = await supabase.from("telegram_links").delete().eq("user_id", user.id);
  if (error) return { ok: false, message: "Could not disconnect." };
  revalidatePath("/profile");
  return { ok: true, message: "Disconnected." };
}
