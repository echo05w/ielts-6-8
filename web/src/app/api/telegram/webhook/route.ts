import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { adminConfigured } from "@/lib/supabase/admin";
import { telegramConfigured } from "@/lib/telegram/api";
import { handleUpdate, type Update } from "@/lib/telegram/bot";

export const maxDuration = 120; // AI feedback can take a while

function secretOk(given: string | null): boolean {
  const want = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!want || !given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(want);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Telegram calls this for every message. Telegram sends the secret in a header; anything else is refused. */
export async function POST(req: Request) {
  if (!telegramConfigured() || !adminConfigured()) return new NextResponse("not configured", { status: 503 });
  if (!secretOk(req.headers.get("x-telegram-bot-api-secret-token"))) return new NextResponse("forbidden", { status: 403 });
  let update: Update;
  try {
    update = (await req.json()) as Update;
  } catch {
    return new NextResponse("bad request", { status: 400 });
  }
  try {
    await handleUpdate(update);
  } catch (e) {
    // Always answer 200 so Telegram does not retry the same update in a loop.
    console.error("telegram update failed", e instanceof Error ? e.message : "unknown");
  }
  return NextResponse.json({ ok: true });
}
