import { NextResponse } from "next/server";
import { adminConfigured, createAdminClient } from "@/lib/supabase/admin";
import { telegramConfigured } from "@/lib/telegram/api";
import { reminderFor } from "@/lib/telegram/bot";

/** Daily reminder, called by Vercel Cron (vercel.json). Vercel sends "Authorization: Bearer $CRON_SECRET". */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new NextResponse("forbidden", { status: 403 });
  if (!telegramConfigured() || !adminConfigured()) return new NextResponse("not configured", { status: 503 });
  const { data } = await createAdminClient().from("telegram_links").select("user_id, chat_id").eq("reminders", true);
  let sent = 0;
  for (const row of data ?? []) {
    try {
      await reminderFor(row.user_id, Number(row.chat_id));
      sent++;
    } catch {
      // one failed chat must not stop the rest
    }
  }
  return NextResponse.json({ ok: true, checked: sent });
}
