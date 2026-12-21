import { createHmac } from "node:crypto";
/** Thin Telegram Bot API client. The token (TELEGRAM_BOT_TOKEN) is server-only. */

export type Button = { text: string; callback_data: string };
export type Keyboard = Button[][];

export function telegramConfigured(): boolean {
  return Boolean(process.env.TELEGRAM_BOT_TOKEN);
}

export function siteUrl(): string {
  return (process.env.SITE_URL || "https://ielts-6-8.vercel.app").replace(/\/$/, "");
}

export function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

async function call(method: string, body: Record<string, unknown>): Promise<boolean> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return false;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) console.error("telegram", method, res.status);
    return res.ok;
  } catch {
    console.error("telegram", method, "network error");
    return false;
  }
}

/** Telegram messages are limited to 4096 characters; long text is split at paragraph breaks. */
function chunks(text: string, max = 3800): string[] {
  if (text.length <= max) return [text];
  const out: string[] = [];
  let cur = "";
  for (const part of text.split("\n\n")) {
    if ((cur + "\n\n" + part).length > max && cur) {
      out.push(cur);
      cur = part;
    } else cur = cur ? cur + "\n\n" + part : part;
  }
  if (cur) out.push(cur);
  return out.flatMap((c) => (c.length > max ? c.match(new RegExp(`.{1,${max}}`, "gs")) ?? [c] : [c]));
}

/** The persistent button keyboard under the chat. Button texts are mapped back to commands in bot.ts. */
export const MENU_KEYS = [
  ["📅 Today", "🔁 Review"],
  ["🃏 Cards", "⚡ Quick 5"],
  ["🐱 Bob", "🎤 Say a word"],
  ["⏱ Timer", "📊 Progress"],
];

export async function send(chatId: number, html: string, keyboard?: Keyboard, opts?: { menu?: boolean }) {
  const parts = chunks(html);
  for (let i = 0; i < parts.length; i++) {
    const last = i === parts.length - 1;
    const markup = last
      ? keyboard
        ? { inline_keyboard: keyboard }
        : opts?.menu
          ? { keyboard: MENU_KEYS, resize_keyboard: true, is_persistent: true, input_field_placeholder: "Ask Bob anything…" }
          : undefined
      : undefined;
    await call("sendMessage", {
      chat_id: chatId,
      text: parts[i],
      parse_mode: "HTML",
      link_preview_options: { is_disabled: true },
      ...(markup ? { reply_markup: markup } : {}),
    });
  }
}

export async function sendAudio(chatId: number, url: string, title: string): Promise<boolean> {
  return call("sendAudio", { chat_id: chatId, audio: url, title });
}

export async function answerCallback(id: string, text?: string) {
  await call("answerCallbackQuery", { callback_query_id: id, ...(text ? { text } : {}) });
}

/** Removes the buttons from a message once it has been answered. */
export async function clearButtons(chatId: number, messageId: number) {
  await call("editMessageReplyMarkup", { chat_id: chatId, message_id: messageId, reply_markup: { inline_keyboard: [] } });
}

/** Downloads a file a user sent (for example a voice note). Refuses anything over maxBytes. */
export async function getFileBytes(fileId: string, maxBytes: number): Promise<{ bytes: Uint8Array; mime: string } | null> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return null;
  try {
    const meta = await fetch(`https://api.telegram.org/bot${token}/getFile?file_id=${encodeURIComponent(fileId)}`).then((r) => r.json());
    const filePath: string | undefined = meta?.result?.file_path;
    const size: number = meta?.result?.file_size ?? 0;
    if (!filePath || size > maxBytes) return null;
    const res = await fetch(`https://api.telegram.org/file/bot${token}/${filePath}`);
    if (!res.ok) return null;
    const buf = new Uint8Array(await res.arrayBuffer());
    if (buf.length > maxBytes) return null;
    return { bytes: buf, mime: filePath.endsWith(".oga") || filePath.endsWith(".ogg") ? "audio/ogg" : "audio/mpeg" };
  } catch {
    return null;
  }
}

/** The webhook secret is derived from the bot token, so the owner only has to set the token (one less secret to paste). */
export function webhookSecret(): string | null {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return null;
  return createHmac("sha256", token).update("ielts-6-8-telegram-webhook").digest("hex").slice(0, 48);
}

/** Registers the webhook and the command menu with Telegram. Safe to call repeatedly. */
export async function registerBot(): Promise<{ ok: boolean; detail: string }> {
  const secret = webhookSecret();
  if (!secret) return { ok: false, detail: "TELEGRAM_BOT_TOKEN is not set" };
  const hook = await call("setWebhook", {
    url: `${siteUrl()}/api/telegram/webhook`,
    secret_token: secret,
    allowed_updates: ["message", "callback_query"],
    drop_pending_updates: true,
  });
  await call("setMyCommands", {
    commands: [
      { command: "today", description: "Today's plan" },
      { command: "plan", description: "Choose 1 or 2 hours a day" },
      { command: "reading", description: "Reading practice" },
      { command: "listening", description: "Listening practice" },
      { command: "vocab", description: "Vocabulary quiz" },
      { command: "writing", description: "Writing task with feedback" },
      { command: "speaking", description: "Speaking (send a voice note)" },
      { command: "speakmock", description: "Full speaking mock (voice notes)" },
      { command: "bob", description: "Ask Bob the Cat (AI coach)" },
      { command: "cards", description: "Vocabulary flashcards" },
      { command: "quick", description: "Quick 5 daily quiz" },
      { command: "say", description: "Say-a-word pronunciation check" },
      { command: "timer", description: "Focus timer" },
      { command: "lang", description: "Bob in Uzbek / Russian / English" },
      { command: "menu", description: "Show the menu buttons" },
      { command: "review", description: "Review your past mistakes" },
      { command: "week", description: "Your weekly report" },
      { command: "progress", description: "Your numbers" },
      { command: "help", description: "All commands" },
    ],
  });
  return { ok: hook, detail: hook ? "webhook registered" : "Telegram refused the webhook" };
}


/** Like call(), but returns Telegram's "result" so callers can inspect it (used by the health check). */
export async function callJson<T = unknown>(method: string, body: Record<string, unknown> = {}): Promise<T | null> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return null;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = (await res.json()) as { ok?: boolean; result?: T };
    return json.ok ? (json.result ?? null) : null;
  } catch {
    return null;
  }
}
