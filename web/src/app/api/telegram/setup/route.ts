import { NextResponse } from "next/server";
import { registerBot, telegramConfigured } from "@/lib/telegram/api";

/**
 * Registers the webhook and the command menu with Telegram, using the token already stored in the deployment.
 * Open https://<site>/api/telegram/setup once after setting TELEGRAM_BOT_TOKEN. It only ever points the webhook at
 * this site and reveals nothing, so it is safe to leave public; running it twice changes nothing.
 */
export async function GET() {
  if (!telegramConfigured()) return NextResponse.json({ ok: false, detail: "TELEGRAM_BOT_TOKEN is not set" }, { status: 503 });
  const r = await registerBot();
  return NextResponse.json(r, { status: r.ok ? 200 : 502 });
}
