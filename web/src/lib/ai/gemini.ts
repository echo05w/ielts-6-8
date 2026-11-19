/**
 * Google Gemini client (Interactions API), SERVER ONLY.
 *
 * The key is read from the server-only env var AI_API_KEY and never reaches the browser: this module is
 * imported only by "use server" actions. Nothing here runs unless the owner has set AI_PROVIDER=gemini
 * and AI_API_KEY in the deployment.
 *
 * API: POST https://generativelanguage.googleapis.com/v1beta/interactions (Google's recommended API since
 * 2026; generateContent is the legacy one). Output text is in steps[type=model_output].content[type=text].
 */
if (typeof window !== "undefined") {
  throw new Error("lib/ai/gemini must only be imported on the server.");
}

const ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/interactions";
const API_REVISION = "2026-05-20";
/**
 * Stable free-tier model; override with AI_MODEL. On 19 Nov 2026 gemini-3.5-flash-lite answered every live
 * request with 503 "high demand", while gemini-3.6-flash answered in about 5 s with minimal thinking.
 */
const DEFAULT_MODEL = "gemini-3.6-flash";
/** Stable free-tier models tried in order when the main one is overloaded (checked 19 Nov 2026). */
const FALLBACK_MODELS = ["gemini-3.5-flash-lite", "gemini-3.8-flash"];
/** Overall budget for one learner request. Flash models think before answering; 45 s was too short live. */
const TIMEOUT_MS = 100_000;
/** Cap for any attempt that is not the last, so one slow model cannot use the whole budget. */
const PER_MODEL_MS = 35_000;
/** Models that accept generation_config.thinking_level = "minimal" (Gemini docs, 19 Nov 2026). */
const MINIMAL_THINKING = new Set(["gemini-3.5-flash-lite", "gemini-3.6-flash", "gemini-3.1-flash-lite"]);

export class AiError extends Error {
  constructor(
    message: string,
    readonly kind: "unavailable" | "provider" | "format",
  ) {
    super(message);
  }
}

export function aiConfigured(): boolean {
  return (process.env.AI_PROVIDER ?? "gemini").toLowerCase() === "gemini" && Boolean(process.env.AI_API_KEY);
}

export function aiModel(): string {
  const m = (process.env.AI_MODEL ?? "").trim();
  return /^[a-z0-9.\-]{3,60}$/.test(m) ? m : DEFAULT_MODEL;
}

type JsonSchema = Record<string, unknown>;

/**
 * Logs Google's error status and a short message. Google's error bodies describe the request problem
 * (model, quota, schema); they do not echo the key. The learner's text is never logged.
 */
async function logProviderError(res: Response, model: string, ms: number): Promise<void> {
  const err = (await res.json().catch(() => null)) as { error?: { status?: string; message?: string } } | null;
  const message = String(err?.error?.message ?? "").replace(/\s+/g, " ").slice(0, 300);
  console.error(`Gemini request failed: HTTP ${res.status} ${err?.error?.status ?? ""} model=${model} ms=${ms} ${message}`);
}

/** Collects the final text from an Interactions response (or a legacy generateContent shape, defensively). */
function extractText(data: unknown): string {
  const d = data as {
    output_text?: string;
    steps?: { type?: string; content?: { type?: string; text?: string }[] }[];
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  if (Array.isArray(d?.steps)) {
    const outputs = d.steps.filter((s) => s?.type === "model_output");
    const last = outputs[outputs.length - 1];
    const text = (last?.content ?? [])
      .filter((c) => c?.type === "text" && typeof c.text === "string")
      .map((c) => c.text)
      .join("");
    if (text) return text;
  }
  if (typeof d?.output_text === "string" && d.output_text) return d.output_text;
  const parts = d?.candidates?.[0]?.content?.parts;
  if (Array.isArray(parts)) {
    const text = parts.map((p) => p?.text ?? "").join("");
    if (text) return text;
  }
  return "";
}

/**
 * Sends one stateless request and returns the parsed JSON object the model produced.
 * The caller validates the shape; this function only guarantees valid JSON.
 */
export async function generateJson(opts: {
  system: string;
  input: string;
  schema: JsonSchema;
  maxOutputTokens?: number;
}): Promise<{ value: unknown; model: string }> {
  if (!aiConfigured()) throw new AiError("AI feedback is not switched on for this site.", "unavailable");
  const model = aiModel();

  const started = Date.now();

  const send = async (m: string, timeoutMs: number): Promise<Response> => {
    const body = JSON.stringify({
      model: m,
      system_instruction: opts.system,
      input: opts.input,
      store: false,
      response_format: { type: "text", mime_type: "application/json", schema: opts.schema },
      generation_config: {
        max_output_tokens: opts.maxOutputTokens ?? 2048,
        // Short structured answers do not need long reasoning; "minimal" is much faster where supported.
        ...(MINIMAL_THINKING.has(m) ? { thinking_level: "minimal" } : {}),
      },
    });
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(ENDPOINT, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-goog-api-key": process.env.AI_API_KEY as string,
          "Api-Revision": API_REVISION,
        },
        body,
        signal: controller.signal,
        cache: "no-store",
      });
    } finally {
      clearTimeout(timer);
    }
  };

  // Free-tier models are often briefly overloaded (HTTP 503 in well under a second). Fall back to the
  // next stable model instead of waiting, within one overall time budget.
  const models = [model, ...FALLBACK_MODELS.filter((m) => m !== model)];
  let res: Response | null = null;
  let used = model;
  try {
    for (const m of models) {
      const left = TIMEOUT_MS - (Date.now() - started);
      if (left < 5_000) break;
      used = m;
      const isLast = m === models[models.length - 1];
      try {
        res = await send(m, isLast ? left : Math.min(left, PER_MODEL_MS));
      } catch (e) {
        // A slow model: move on to the next one unless this was the last.
        if (isLast) throw e;
        console.error(`Gemini request timed out: model=${m} ms=${Date.now() - started}`);
        continue;
      }
      if (res.status !== 500 && res.status !== 503) break;
      await logProviderError(res, m, Date.now() - started);
    }
  } catch {
    throw new AiError("The AI service did not respond. Please try again in a minute.", "provider");
  }
  if (!res) throw new AiError("The AI service did not respond. Please try again in a minute.", "provider");

  if (res.status === 500 || res.status === 503) {
    throw new AiError("The AI service is busy right now. Please try again in a few minutes.", "provider");
  }
  if (!res.ok) {
    await logProviderError(res, used, Date.now() - started);
    const msg =
      res.status === 429
        ? "The AI service is busy or today's free limit was reached. Please try again later."
        : res.status === 400 || res.status === 404
          ? "The AI service rejected the request (check AI_MODEL in the deployment settings)."
          : res.status === 401 || res.status === 403
            ? "The AI service key is missing or invalid (owner: check AI_API_KEY)."
            : "The AI service returned an error. Please try again later.";
    throw new AiError(msg, "provider");
  }

  const data = await res.json().catch(() => null);
  console.log(`Gemini ok: model=${used} ms=${Date.now() - started} status=${(data as { status?: string })?.status ?? "-"}`);
  const text = extractText(data).trim();
  if (!text) throw new AiError("The AI service returned an empty answer. Please try again.", "format");
  try {
    // Strip a Markdown fence if the model added one despite JSON mode.
    const cleaned = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
    return { value: JSON.parse(cleaned), model: used };
  } catch {
    throw new AiError("The AI answer was not in the expected format. Please try again.", "format");
  }
}
