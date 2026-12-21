"use server";

import { createClient } from "@/lib/supabase/server";
import { AiError, aiConfigured, generateJson } from "@/lib/ai/gemini";
import { BOB_DAILY_LIMIT, BOB_MAX_INPUT, BOB_SCHEMA, bobInput, bobSystem, cleanHistory, validateBob } from "@/lib/ai/bob";
import { focusForDay, loadDayProgress } from "@/lib/programme";

export type BobResult = { ok: true; reply: string; left: number } | { ok: false; message: string };

/** One chat turn with Bob. The text is not stored; a counter row keeps the daily limit honest. */
export async function askBob(history: unknown, message: string): Promise<BobResult> {
  const text = typeof message === "string" ? message.replace(/\s+/g, " ").trim().slice(0, BOB_MAX_INPUT) : "";
  if (!text) return { ok: false, message: "Type a question for Bob first." };
  if (!aiConfigured()) return { ok: false, message: "Bob is asleep: AI is not switched on for this site yet." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "Please sign in again." };

  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const { count, error: countError } = await supabase
    .from("ai_feedback")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("kind", "chat")
    .gte("created_at", since);
  if (countError) return { ok: false, message: "Bob needs a database update first (migration 0018, owner step)." };
  if ((count ?? 0) >= BOB_DAILY_LIMIT) return { ok: false, message: `Bob has answered ${BOB_DAILY_LIMIT} questions today and needs a nap. Try again tomorrow.` };

  const { data: programme } = await supabase.from("user_programmes").select("start_date").eq("user_id", user.id).maybeSingle();
  const day = (await loadDayProgress(supabase, user.id, programme?.start_date ?? null)).day;

  try {
    const { value, model } = await generateJson({
      system: bobSystem({ day, focus: day ? focusForDay(day) : null }),
      input: bobInput(cleanHistory(history), text),
      schema: BOB_SCHEMA,
      maxOutputTokens: 700,
    });
    const reply = validateBob(value);
    if (!reply) return { ok: false, message: "Bob mumbled something I could not read. Please ask again." };
    await supabase.from("ai_feedback").insert({ user_id: user.id, kind: "chat", day_number: day ?? 1, ref_id: "bob", model, output: {} });
    return { ok: true, reply, left: Math.max(0, BOB_DAILY_LIMIT - (count ?? 0) - 1) };
  } catch (e) {
    return { ok: false, message: e instanceof AiError ? e.message : "Bob tripped over a ball of wool. Please try again." };
  }
}
