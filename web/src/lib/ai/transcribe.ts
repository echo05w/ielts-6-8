/**
 * Speech-to-text with Gemini (generateContent with inline audio), SERVER ONLY.
 * Used for Telegram voice notes. The transcript is only used to give feedback on fluency, vocabulary and grammar;
 * pronunciation cannot be judged from text. Audio is not stored anywhere by this app.
 */
if (typeof window !== "undefined") {
  throw new Error("lib/ai/transcribe must only be imported on the server.");
}
import { AiError, aiConfigured, aiModel } from "@/lib/ai/gemini";

const MODELS_FALLBACK = ["gemini-3.6-flash", "gemini-3.5-flash-lite", "gemini-3.8-flash"];

export async function transcribeAudio(bytes: Uint8Array, mime: string): Promise<string> {
  if (!aiConfigured()) throw new AiError("AI is not switched on for this site.", "unavailable");
  const data = Buffer.from(bytes).toString("base64");
  const models = [aiModel(), ...MODELS_FALLBACK.filter((m) => m !== aiModel())];
  let lastStatus = 0;
  for (const model of models) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 40_000);
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": process.env.AI_API_KEY as string },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: "Transcribe this English speech exactly as spoken, including hesitations like 'um'. Output only the transcript text, nothing else. If there is no speech, output NO_SPEECH.",
                },
                { inline_data: { mime_type: mime || "audio/ogg", data } },
              ],
            },
          ],
          generationConfig: { maxOutputTokens: 1500 },
        }),
        signal: controller.signal,
        cache: "no-store",
      });
      lastStatus = res.status;
      if (res.status === 500 || res.status === 503) continue;
      if (!res.ok) break;
      const json = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
      const text = (json.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? "").join("").trim();
      if (!text || text === "NO_SPEECH") throw new AiError("I could not hear any speech in that voice note.", "format");
      return text.slice(0, 4000);
    } catch (e) {
      if (e instanceof AiError) throw e;
      // timeout or network: try the next model
    } finally {
      clearTimeout(timer);
    }
  }
  console.error(`Transcription failed: last HTTP status ${lastStatus}`);
  throw new AiError("I could not transcribe that voice note right now. Please try again, or type what you said.", "provider");
}
