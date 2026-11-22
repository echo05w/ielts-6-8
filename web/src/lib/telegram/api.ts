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

export async function send(chatId: number, html: string, keyboard?: Keyboard) {
  const parts = chunks(html);
  for (let i = 0; i < parts.length; i++) {
    await call("sendMessage", {
      chat_id: chatId,
      text: parts[i],
      parse_mode: "HTML",
      link_preview_options: { is_disabled: true },
      ...(keyboard && i === parts.length - 1 ? { reply_markup: { inline_keyboard: keyboard } } : {}),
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
