/**
 * Daily self-check for the Telegram bot. Runs from the morning cron:
 *  - the database answers,
 *  - Telegram accepts our token,
 *  - the webhook points at this site and has no recent delivery error (if it does, it is re-registered).
 * Any problem is sent to the owner's Telegram chat (ALERT_CHAT_ID, or the earliest linked chat).
 */
import { createAdminClient } from "@/lib/supabase/admin";
import { callJson, registerBot, send, siteUrl } from "@/lib/telegram/api";

type WebhookInfo = { url?: string; pending_update_count?: number; last_error_date?: number; last_error_message?: string };

export async function runHealthCheck(): Promise<{ ok: boolean; problems: string[] }> {
  const problems: string[] = [];
  const db = createAdminClient();

  const { error } = await db.from("telegram_links").select("user_id", { head: true, count: "exact" }).limit(1);
  if (error) problems.push("Database check failed.");

  const me = await callJson<{ username?: string }>("getMe");
  if (!me) problems.push("Telegram rejected the bot token (revoked?).");

  const info = await callJson<WebhookInfo>("getWebhookInfo");
  if (me && info) {
    const wanted = `${siteUrl()}/api/telegram/webhook`;
    const recentError = info.last_error_date && Date.now() / 1000 - info.last_error_date < 24 * 3600;
    if (info.url !== wanted) {
      const r = await registerBot();
      problems.push(`Webhook pointed at the wrong place; re-registered (${r.detail}).`);
    } else if (recentError) {
      problems.push(`Webhook delivery error in the last 24 h: ${String(info.last_error_message ?? "unknown").slice(0, 120)}.`);
    }
    if ((info.pending_update_count ?? 0) > 20) problems.push(`${info.pending_update_count} Telegram updates are waiting (webhook may be failing).`);
  }

  if (problems.length > 0) {
    let chat = Number(process.env.ALERT_CHAT_ID ?? 0);
    if (!chat) {
      const { data } = await db.from("telegram_links").select("chat_id").order("linked_at").limit(1);
      chat = Number(data?.[0]?.chat_id ?? 0);
    }
    if (chat) await send(chat, `⚠️ <b>IELTS bot health check</b>\n${problems.map((p) => "• " + p).join("\n")}`);
  }
  return { ok: problems.length === 0, problems };
}
