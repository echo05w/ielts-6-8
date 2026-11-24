/**
 * Gemini with inline media (generateContent), SERVER ONLY:
 *  - transcribeAudio: speech-to-text for Telegram voice notes,
 *  - readHandwriting: reads a photo of handwritten English text.
 * The results are only used for feedback; nothing is stored by this module.
 */
if (typeof window !== "undefined") {
  throw new Error("lib/ai/transcribe must only be imported on the server.");
}
import { AiError, aiConfigured, aiModel } from "@/lib/ai/gemini";

const MODELS_FALLBACK = ["gemini-3.6-flash", "gemini-3.5-flash-lite", "gemini-3.8-flash"];

async function extract(opts: { prompt: string; bytes: Uint8Array; mime: string; none: string; noneMessage: string; failMessage: string; maxChars: number }): Promise<string> {
  if (!aiConfigured()) throw new AiError("AI is not switched on for this site.", "unavailable");
  const data = Buffer.from(opts.bytes).toString("base64");
  const models = [aiModel(), ...MODELS_FALLBACK.filter((m) => m !== aiModel())];
  let lastStatus = 0;
  for (const model of models) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 45_000);
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": process.env.AI_API_KEY as string },
        body: JSON.stringify({
          contents: [{ parts: [{ text: opts.prompt }, { inline_data: { mime_type: opts.mime, data } }] }],
          generationConfig: { maxOutputTokens: 1800 },
        }),
        signal: controller.signal,
        cache: "no-store",
      });
      lastStatus = res.status;
      if (res.status === 500 || res.status === 503) continue;
      if (!res.ok) break;
      const json = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
      const text = (json.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? "").join("").trim();
      if (!text || text === opts.none) throw new AiError(opts.noneMessage, "format");
      return text.slice(0, opts.maxChars);
    } catch (e) {
      if (e instanceof AiError) throw e;
      // timeout or network: try the next model
    } finally {
      clearTimeout(timer);
    }
  }
  console.error(`Gemini media request failed: last HTTP status ${lastStatus}`);
  throw new AiError(opts.failMessage, "provider");
}

export function transcribeAudio(bytes: Uint8Array, mime: string): Promise<string> {
  return extract({
    prompt: "Transcribe this English speech exactly as spoken, including hesitations like 'um'. Output only the transcript text, nothing else. If there is no speech, output NO_SPEECH.",
    bytes,
    mime: mime || "audio/ogg",
    none: "NO_SPEECH",
    noneMessage: "I could not hear any speech in that voice note.",
    failMessage: "I could not transcribe that voice note right now. Please try again, or type what you said.",
    maxChars: 4000,
  });
}

export function readHandwriting(bytes: Uint8Array, mime: string): Promise<string> {
  return extract({
    prompt:
      "Transcribe the handwritten or printed English text in this photo exactly as written, keeping paragraph breaks and keeping any spelling or grammar mistakes (do not correct them). Output only the text, nothing else. If there is no readable text, output NO_TEXT.",
    bytes,
    mime: mime || "image/jpeg",
    none: "NO_TEXT",
    noneMessage: "I could not read any text in that photo. Try a sharper, well-lit picture of the page.",
    failMessage: "I could not read that photo right now. Please try again in a minute, or type the text.",
    maxChars: 6000,
  });
}
