"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { audioAvailable } from "@/lib/listening-audio";
import { loadDayProgress } from "@/lib/programme";
import { estimateBand, formById, readingAnswerIsCorrect } from "@/lib/diagnostic";
import { writingFeedback } from "@/lib/writing-feedback";

export type DiagnosticResult = { ok: boolean; message: string };

const MAX_WRITING_CHARS = 20000;

function cleanAnswers(raw: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v === "string" && k.length <= 32 && v.length <= 12) out[k] = v;
  }
  return out;
}

/**
 * Scores the diagnostic on the server (answer keys never reach the browser), works out the
 * estimated band range and saves one immutable attempt.
 */
export async function submitDiagnostic(
  formId: string,
  readingRaw: Record<string, string>,
  listeningRaw: Record<string, string> | null,
  writingBody: string,
): Promise<DiagnosticResult> {
  const form = formById(formId);
  if (!form) return { ok: false, message: "Unknown diagnostic form." };

  const reading = cleanAnswers(readingRaw);
  if (form.reading.questions.some((q) => reading[q.id] === undefined)) {
    return { ok: false, message: "Answer every reading question before submitting." };
  }

  // Listening counts only when its recording exists; otherwise the estimate is reading-only.
  const hasAudio = audioAvailable(form.listening.audioFile);
  const listening = hasAudio ? cleanAnswers(listeningRaw) : null;
  if (listening && form.listening.questions.some((q) => listening[q.id] === undefined)) {
    return { ok: false, message: "Answer every listening question before submitting." };
  }

  const body = typeof writingBody === "string" ? writingBody.slice(0, MAX_WRITING_CHARS) : "";

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "Please sign in again." };

  const readingDetail = form.reading.questions.map((q) => ({
    id: q.id,
    given: reading[q.id],
    isCorrect: readingAnswerIsCorrect(q, reading[q.id]),
  }));
  const readingCorrect = readingDetail.filter((d) => d.isCorrect).length;

  const listeningDetail = listening
    ? form.listening.questions.map((q) => ({ id: q.id, given: listening[q.id], isCorrect: listening[q.id] === String(q.answer) }))
    : null;
  const listeningCorrect = listeningDetail ? listeningDetail.filter((d) => d.isCorrect).length : null;

  const estimate = estimateBand(
    { correct: readingCorrect, total: form.reading.questions.length },
    listeningDetail ? { correct: listeningCorrect!, total: form.listening.questions.length } : null,
  );
  const fb = writingFeedback(body, form.writing.task, form.writing.minWords);

  const { data: programme } = await supabase.from("user_programmes").select("start_date").eq("user_id", user.id).maybeSingle();

  const { error } = await supabase.from("diagnostic_attempts").insert({
    user_id: user.id,
    form_id: form.id,
    programme_day: (await loadDayProgress(supabase, user.id, programme?.start_date ?? null)).day,
    reading_correct: readingCorrect,
    reading_total: form.reading.questions.length,
    listening_correct: listeningCorrect,
    listening_total: listeningDetail ? form.listening.questions.length : null,
    writing_body: body,
    writing_words: fb.words,
    writing_checks_met: fb.checks.filter((c) => c.status === "met").length,
    writing_checks_total: fb.checks.length,
    band_low: estimate.low,
    band_high: estimate.high,
    details: {
      reading: readingDetail,
      listening: listeningDetail,
      skills: estimate.skills,
      based_on: estimate.basedOn,
    },
  });
  if (error) return { ok: false, message: "Could not save your diagnostic. Your answers are still on the page; try again." };

  revalidatePath("/diagnostic");
  revalidatePath("/progress");
  revalidatePath("/dashboard");
  return { ok: true, message: "Diagnostic saved." };
}
