import { NextResponse } from "next/server";
import { adminConfigured, createAdminClient } from "@/lib/supabase/admin";
import { telegramConfigured, send } from "@/lib/telegram/api";

export const dynamic = "force-dynamic";

/**
 * Called once a minute by Supabase (pg_cron, see supabase/cron_tick.sql). It only messages people whose study timer has
 * already ended, and marks each timer as done first, so calling it more often (or by anyone) cannot cause duplicates.
 */
export async function GET() {
  if (!telegramConfigured() || !adminConfigured()) return NextResponse.json({ ok: false }, { status: 503 });
  const db = createAdminClient();
  const { data: due } = await db
    .from("telegram_timers")
    .select("id, chat_id, minutes")
    .eq("notified", false)
    .eq("cancelled", false)
    .lte("ends_at", new Date().toISOString())
    .limit(50);
  let sent = 0;
  for (const t of due ?? []) {
    // Claim the timer first: only the call that flips the flag sends the message.
    const { data: claimed } = await db.from("telegram_timers").update({ notified: true }).eq("id", t.id).eq("notified", false).select("id");
    if (!claimed || claimed.length === 0) continue;
    await send(Number(t.chat_id), `⏰ <b>Time's up!</b> ${t.minutes} focused minutes done. Well done. Take a 5-minute break, or start another: /timer`, [
      [{ text: "Another round", callback_data: `tm:again:${t.minutes}` }, { text: "Today's plan", callback_data: "go:today" }],
    ]);
    sent++;
  }
  return NextResponse.json({ ok: true, sent });
}
