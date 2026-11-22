import { NextResponse } from "next/server";
import { adminConfigured, createAdminClient } from "@/lib/supabase/admin";
import { telegramConfigured } from "@/lib/telegram/api";
import { reminderFor, weeklyReportFor } from "@/lib/telegram/bot";
import { runHealthCheck } from "@/lib/telegram/health";

/**
 * Called by Vercel Cron (vercel.json), which sends "Authorization: Bearer $CRON_SECRET".
 * Hobby plans allow two daily crons, so each one does more than one job:
 *  - morning (default): health check, then the morning reminder
 *  - ?mode=evening: evening nudge, plus the weekly report on Sundays
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new NextResponse("forbidden", { status: 403 });
  if (!telegramConfigured() || !adminConfigured()) return new NextResponse("not configured", { status: 503 });
  const evening = new URL(req.url).searchParams.get("mode") === "evening";
  const sunday = new Date().getUTCDay() === 0;

  let health: { ok: boolean; problems: string[] } | null = null;
  if (!evening) {
    try {
      health = await runHealthCheck();
    } catch {
      health = { ok: false, problems: ["Health check crashed."] };
    }
  }

  const { data } = await createAdminClient().from("telegram_links").select("user_id, chat_id").eq("reminders", true);
  let checked = 0;
  for (const row of data ?? []) {
    try {
      await reminderFor(row.user_id, Number(row.chat_id), evening);
      if (evening && sunday) await weeklyReportFor(row.user_id, Number(row.chat_id));
      checked++;
    } catch {
      // one failed chat must not stop the rest
    }
  }
  return NextResponse.json({ ok: true, checked, evening, health });
}
