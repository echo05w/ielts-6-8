"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { gradeMistake } from "@/lib/mistakes";
import { VOCABULARY } from "@/lib/vocabulary-items";

async function me() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, userId: user?.id ?? null };
}

/** Self-graded review of a saved mistake. Right answers push it further away; "again" brings it back tomorrow. */
export async function gradeMistakeAction(id: string, gotIt: boolean): Promise<{ ok: boolean }> {
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) return { ok: false };
  const { supabase, userId } = await me();
  if (!userId) return { ok: false };
  const ok = await gradeMistake(supabase, userId, id, gotIt);
  revalidatePath("/review");
  return { ok };
}

/** A difficult word the learner now knows becomes "learned"; otherwise it stays difficult. */
export async function gradeWordAction(wordId: string, gotIt: boolean): Promise<{ ok: boolean }> {
  if (!VOCABULARY.some((w) => w.id === wordId)) return { ok: false };
  const { supabase, userId } = await me();
  if (!userId) return { ok: false };
  if (gotIt) {
    const { error } = await supabase
      .from("user_vocabulary")
      .upsert({ user_id: userId, word_id: wordId, status: "learned", updated_at: new Date().toISOString() }, { onConflict: "user_id,word_id" });
    revalidatePath("/review");
    return { ok: !error };
  }
  return { ok: true };
}
