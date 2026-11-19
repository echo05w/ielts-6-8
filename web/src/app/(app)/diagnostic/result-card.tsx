import { formById, formatBand } from "@/lib/diagnostic";
import { LocalTime } from "@/components/local-time";
import { WritingFeedbackPanel } from "../programme/[day]/writing/writing-feedback-panel";

type Answer = { id: string; given: string; isCorrect: boolean };
export type Attempt = {
  id: string;
  form_id: string;
  programme_day: number | null;
  reading_correct: number;
  reading_total: number;
  listening_correct: number | null;
  listening_total: number | null;
  writing_body: string;
  writing_words: number;
  writing_checks_met: number;
  writing_checks_total: number;
  band_low: number;
  band_high: number;
  details: { reading?: Answer[]; listening?: Answer[] | null; based_on?: string[] };
  completed_at: string;
};

/** Latest diagnostic: estimated range, per-skill scores, answer review and writing checks. */
export function LatestResult({ attempt }: { attempt: Attempt }) {
  const form = formById(attempt.form_id);
  const basedOn = attempt.details.based_on?.length ? attempt.details.based_on : ["reading"];
  const readingAnswers = attempt.details.reading ?? [];
  const listeningAnswers = attempt.details.listening ?? null;

  return (
    <section className="card space-y-6 p-5 md:p-6" aria-labelledby="diag-result">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="diag-result" className="eyebrow">
          Latest result · <LocalTime iso={attempt.completed_at} mode="date" />
        </h2>
        <span className="rounded-md border border-[var(--border)] px-2 py-0.5 text-xs text-[var(--text-muted)]">
          Estimate · not an official IELTS result
        </span>
      </div>

      <div>
        <p className="text-4xl font-semibold tracking-tight">
          {formatBand(attempt.band_low)}–{formatBand(attempt.band_high)}
        </p>
        <p className="mt-2 text-sm text-[var(--text-muted)]">
          Estimated band range from {basedOn.join(" and ")}
          {basedOn.includes("listening") ? "" : " only (no listening recording yet)"}. With only{" "}
          {attempt.reading_total + (attempt.listening_total ?? 0)} questions the range is wide on purpose; a full test has 80.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Reading" value={`${attempt.reading_correct} / ${attempt.reading_total}`} />
        <Stat
          label="Listening"
          value={attempt.listening_total ? `${attempt.listening_correct} / ${attempt.listening_total}` : "Skipped"}
        />
        <Stat label="Writing checks" value={`${attempt.writing_checks_met} / ${attempt.writing_checks_total}`} hint={`${attempt.writing_words} words · no band`} />
      </div>

      {form ? (
        <details className="rounded-xl border border-[var(--border)]">
          <summary className="cursor-pointer select-none px-4 py-3 text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text)]">
            Review answers
          </summary>
          <div className="space-y-6 border-t border-[var(--border)] p-4">
            <div>
              <p className="eyebrow mb-3">Reading · {form.reading.title}</p>
              <ol className="space-y-3 text-sm">
                {form.reading.questions.map((q, i) => {
                  const a = readingAnswers.find((x) => x.id === q.id);
                  const correctText = q.type === "tfng" ? q.answer : q.options[q.answer];
                  const givenText = a ? (q.type === "tfng" ? a.given : q.options[Number(a.given)]) : "—";
                  return (
                    <li key={q.id}>
                      <p className="font-medium">
                        {i + 1}. {q.text}
                      </p>
                      <p className={a?.isCorrect ? "text-[var(--success)]" : "text-[var(--danger)]"}>
                        {a?.isCorrect ? `Correct: ${givenText}.` : `You chose ${givenText}; the answer is ${correctText}.`}
                      </p>
                      <p className="text-[var(--text-muted)]">{q.explanation}</p>
                    </li>
                  );
                })}
              </ol>
            </div>
            {listeningAnswers ? (
              <div>
                <p className="eyebrow mb-3">Listening · {form.listening.title}</p>
                <ol className="space-y-3 text-sm">
                  {form.listening.questions.map((q, i) => {
                    const a = listeningAnswers.find((x) => x.id === q.id);
                    return (
                      <li key={q.id}>
                        <p className="font-medium">
                          {i + 1}. {q.text}
                        </p>
                        <p className={a?.isCorrect ? "text-[var(--success)]" : "text-[var(--danger)]"}>
                          {a?.isCorrect
                            ? `Correct: ${q.options[q.answer]}.`
                            : `You chose ${a ? q.options[Number(a.given)] : "—"}; the answer is ${q.options[q.answer]}.`}
                        </p>
                        <p className="text-[var(--text-muted)]">{q.explanation}</p>
                      </li>
                    );
                  })}
                </ol>
                <details className="mt-3 text-sm">
                  <summary className="cursor-pointer text-[var(--text-muted)]">Transcript</summary>
                  <div className="mt-2 space-y-1">
                    {form.listening.transcript.map((line, i) => (
                      <p key={i}>{line}</p>
                    ))}
                  </div>
                </details>
              </div>
            ) : null}
          </div>
        </details>
      ) : null}

      {form && attempt.writing_body ? (
        <WritingFeedbackPanel
          text={attempt.writing_body}
          task={form.writing.task}
          minWords={form.writing.minWords}
          title="Writing · automated checks"
          bare
        />
      ) : null}
    </section>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-[var(--border)] p-4">
      <p className="eyebrow">{label}</p>
      <p className="mt-1 text-xl font-semibold">{value}</p>
      {hint ? <p className="mt-1 text-xs text-[var(--text-faint)]">{hint}</p> : null}
    </div>
  );
}
