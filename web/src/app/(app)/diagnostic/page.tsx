import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { audioAvailable } from "@/lib/listening-audio";
import { loadDayProgress } from "@/lib/programme";
import {
  CHECKPOINT_DAYS,
  DIAGNOSTIC_GAP_DAYS,
  diagnosticDue,
  formForAttempt,
  formatBand,
} from "@/lib/diagnostic";
import { DiagnosticRunner } from "./diagnostic-runner";
import { LatestResult, type Attempt } from "./result-card";
import { LocalTime } from "@/components/local-time";

export const metadata: Metadata = { title: "Diagnostic" };

export default async function DiagnosticPage({ searchParams }: { searchParams: Promise<{ retake?: string }> }) {
  const { retake } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: rows, error: tableError }, { data: programme }] = await Promise.all([
    supabase
      .from("diagnostic_attempts")
      .select(
        "id, form_id, programme_day, reading_correct, reading_total, listening_correct, listening_total, writing_body, writing_words, writing_checks_met, writing_checks_total, band_low, band_high, details, completed_at",
      )
      .eq("user_id", user!.id)
      .order("completed_at", { ascending: false })
      .limit(20),
    supabase.from("user_programmes").select("start_date").eq("user_id", user!.id).maybeSingle(),
  ]);

  const attempts = (rows ?? []) as Attempt[];
  const latest = attempts[0] ?? null;
  const day = (await loadDayProgress(supabase, user!.id, programme?.start_date ?? null)).day;
  const due = diagnosticDue(day, latest ? new Date(latest.completed_at) : null, new Date());
  const showRunner = !tableError && (!latest || due || retake === "1");

  const form = formForAttempt(attempts.length);
  const hasAudio = audioAvailable(form.listening.audioFile);

  return (
    <div className="space-y-8">
      <header>
        <p className="eyebrow">Assessment</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">Diagnostic</h1>
        <p className="mt-3 max-w-2xl text-[var(--text-muted)]">
          One reading passage, one listening recording and one essay, about an hour in total. Reading and listening are
          scored and turned into an <strong className="font-semibold text-[var(--text)]">estimated band range</strong>.
          This is a short practice test written for this programme, so the result is an estimate, not an official IELTS
          score. Suggested on programme days {CHECKPOINT_DAYS.join(", ")}.
        </p>
      </header>

      {tableError ? (
        <section className="card p-5 md:p-6 text-sm">
          <p className="font-medium text-[var(--warning)]">Diagnostics are not switched on yet.</p>
          <p className="mt-2 text-[var(--text-muted)]">
            The database update for this feature (<code>supabase/migrations/0011_diagnostic.sql</code>) has not been
            applied. Your administrator needs to run it in the Supabase SQL editor; nothing can be saved until then.
          </p>
        </section>
      ) : null}

      {latest ? <LatestResult attempt={latest} /> : null}

      {attempts.length > 1 ? (
        <section className="card p-5 md:p-6">
          <h2 className="eyebrow mb-3">Earlier attempts</h2>
          <ul className="divide-y divide-[var(--border)] text-sm">
            {attempts.slice(1).map((a) => (
              <li key={a.id} className="flex flex-wrap justify-between gap-2 py-2.5">
                <span>
                  {formatBand(a.band_low)}–{formatBand(a.band_high)} estimated
                  {a.programme_day ? ` · day ${a.programme_day}` : ""}
                </span>
                <span className="text-[var(--text-muted)]"><LocalTime iso={a.completed_at} mode="date" /></span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {showRunner ? (
        <>
          {latest && !due ? (
            <p className="text-sm text-[var(--text-muted)]">
              Retaking within {DIAGNOSTIC_GAP_DAYS} days mostly measures memory of the test, so treat a new result with care.
            </p>
          ) : null}
          <DiagnosticRunner
            key={form.id + attempts.length}
            formId={form.id}
            reading={{
              title: form.reading.title,
              paragraphs: form.reading.paragraphs,
              questions: form.reading.questions.map((q) =>
                q.type === "mcq" ? { id: q.id, type: q.type, text: q.text, options: q.options } : { id: q.id, type: q.type, text: q.text },
              ),
            }}
            listening={
              hasAudio
                ? {
                    title: form.listening.title,
                    audioSrc: `/audio/${form.listening.audioFile}`,
                    questions: form.listening.questions.map((q) => ({ id: q.id, text: q.text, options: q.options })),
                  }
                : null
            }
            writing={form.writing}
          />
        </>
      ) : tableError ? null : (
        <section className="card p-5 md:p-6 text-sm">
          <p>
            Your next diagnostic is suggested at the next checkpoint day, at least {DIAGNOSTIC_GAP_DAYS} days after the last
            one.
          </p>
          <Link href="/diagnostic?retake=1" className="btn-ghost mt-4 inline-flex">
            Take it now anyway
          </Link>
        </section>
      )}
    </div>
  );
}
