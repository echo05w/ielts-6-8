import { NextResponse } from "next/server";
import { adminConfigured, createAdminClient } from "@/lib/supabase/admin";
import { telegramConfigured } from "@/lib/telegram/api";
import { reminderFor } from "@/lib/telegram/bot";

/**
 * Daily reminders, called by Vercel Cron (vercel.json). Vercel sends "Authorization: Bearer $CRON_SECRET".
 * ?mode=evening sends the evening nudge (only when today's activities are not finished).
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new NextResponse("forbidden", { status: 403 });
  if (!telegramConfigured() || !adminConfigured()) return new NextResponse("not configured", { status: 503 });
  const evening = new URL(req.url).searchParams.get("mode") === "evening";
  const { data } = await createAdminClient().from("telegram_links").select("user_id, chat_id").eq("reminders", true);
  let checked = 0;
  for (const row of data ?? []) {
    try {
      await reminderFor(row.user_id, Number(row.chat_id), evening);
      checked++;
    } catch {
      // one failed chat must not stop the rest
    }
  }
  return NextResponse.json({ ok: true, checked, evening });
}
