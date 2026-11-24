"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { submitReading } from "../reading-vocab-actions";
import { sentences, type ReadingCoach } from "@/lib/reading-evidence";

/** What the browser receives. `answer` and `explanation` are only present after the day is submitted. */
export type PublicQuestion =
  | { id: string; type: "tfng"; text: string; answer?: "TRUE" | "FALSE" | "NOT GIVEN"; explanation?: string }
  | { id: string; type: "mcq"; text: string; options: string[]; answer?: number; explanation?: string };
export type PublicPassage = { id: string; title: string; paragraphs: string[]; questions: PublicQuestion[] };

type Result = { correct: number; total: number; answers: { id: string; given: string; isCorrect: boolean }[] } | null;

export function ReadingForm({
  day,
  passage,
  done,
  result,
  coach,
  scorePercent,
}: {
  day: number;
  passage: PublicPassage;
  done: boolean;
  result: Result;
  coach: ReadingCoach | null;
  scorePercent: number | null;
}) {
  const router = useRouter();
  // Which question's evidence is highlighted in the passage (after submitting).
  const [showQ, setShowQ] = useState<string | null>(null);
  const active = done && showQ ? coach?.questions[showQ]?.evidence ?? null : null;

  function showEvidence(qid: string) {
    setShowQ(qid);
    requestAnimationFrame(() => document.getElementById("evidence-mark")?.scrollIntoView({ behavior: "smooth", block: "center" }));
  }
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [seconds, setSeconds] = useState(0);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (done) return;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [done]);

  const allAnswered = passage.questions.every((q) => answers[q.id] !== undefined && answers[q.id] !== "");

  function submit() {
    setMessage("");
    startTransition(async () => {
      const res = await submitReading(day, answers, seconds);
      setMessage(res.message);
      if (res.ok) router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <section className="card space-y-4 p-5 md:p-6">
        <p className="eyebrow">Passage</p>
        {passage.paragraphs.map((p, i) => (
          <p key={i} className="leading-relaxed text-[var(--text)]">
            {done ? <span className="mr-2 rounded border border-[var(--border)] px-1.5 text-xs text-[var(--text-faint)]">{i + 1}</span> : null}
            {active && active.paragraph === i
              ? sentences(p).map((s, j) =>
                  j === active.sentence ? (
                    <mark key={j} id="evidence-mark" className="rounded px-0.5" style={{ background: "color-mix(in srgb, var(--warning) 38%, transparent)", color: "inherit" }}>
                      {s}{" "}
                    </mark>
                  ) : (
                    <span key={j}>{s} </span>
                  ),
                )
              : p}
          </p>
        ))}
      </section>

      <section className="card space-y-6 p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="eyebrow">Questions</p>
          {!done ? <span className="text-sm text-[var(--text-muted)]">Time {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</span> : null}
        </div>

        {done && result ? (
          <p className="text-lg font-semibold">
            Score: {result.correct} of {result.total} ({scorePercent}%). This is an objective practice score, not an official IELTS result.
          </p>
        ) : null}

        {done && coach ? (
          <div className="rounded-xl border border-[var(--border-strong)] p-4">
            <p className="font-medium">How to do better next time</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[var(--text-muted)]">
              {coach.summary.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
        ) : null}

        <ol className="space-y-6">
          {passage.questions.map((q, i) => {
            const given = done ? result?.answers.find((a) => a.id === q.id) : undefined;
            return (
              <li key={q.id} className="space-y-3">
                <p className="font-medium">
                  {i + 1}. {q.text}
                </p>
                {q.type === "tfng" ? (
                  <div className="flex flex-wrap gap-2">
                    {(["TRUE", "FALSE", "NOT GIVEN"] as const).map((opt) => (
                      <label key={opt} className="btn-ghost cursor-pointer text-sm">
                        <input
                          type="radio"
                          name={q.id}
                          value={opt}
                          disabled={done}
                          checked={(done ? given?.given : answers[q.id]) === opt}
                          onChange={() => setAnswers((a) => ({ ...a, [q.id]: opt }))}
                          className="mr-2"
                        />
                        {opt}
                      </label>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {q.options.map((opt, idx) => (
                      <label key={opt} className="flex cursor-pointer items-start gap-2 text-sm">
                        <input
                          type="radio"
                          name={q.id}
                          value={String(idx)}
                          disabled={done}
                          checked={(done ? given?.given : answers[q.id]) === String(idx)}
                          onChange={() => setAnswers((a) => ({ ...a, [q.id]: String(idx) }))}
                          className="mt-1"
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                )}
                {done && given ? (
                  <div className="space-y-2">
                    <p className={`text-sm ${given.isCorrect ? "text-[var(--success)]" : "text-[var(--danger)]"}`}>
                      {given.isCorrect ? "Correct. " : "Incorrect. "}
                      {q.explanation}
                    </p>
                    {!given.isCorrect ? (
                      <p className="text-sm text-[var(--text-muted)]">
                        Correct answer: <strong>{q.type === "tfng" ? q.answer : q.options[q.answer ?? 0]}</strong>
                      </p>
                    ) : null}
                    {coach?.questions[q.id] ? (
                      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3 text-sm">
                        {coach.questions[q.id].evidence ? (
                          <>
                            <p className="text-[var(--text-faint)]">
                              {coach.questions[q.id].evidence!.related ? "Closest related sentence" : "Where the answer is"} · Paragraph {coach.questions[q.id].evidence!.paragraph + 1}
                            </p>
                            <p className="mt-1">&ldquo;{coach.questions[q.id].evidence!.text}&rdquo;</p>
                            <button type="button" onClick={() => showEvidence(q.id)} className="mt-2 text-xs underline">
                              Highlight in the passage
                            </button>
                          </>
                        ) : (
                          <p className="text-[var(--text-muted)]">No single sentence matched for this question. Reread the paragraph the question is about.</p>
                        )}
                        <p className="mt-2 text-[var(--text-muted)]">
                          <span className="font-medium text-[var(--text)]">Next time: </span>
                          {coach.questions[q.id].tip}
                        </p>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ol>

        {!done ? (
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" onClick={submit} disabled={pending || !allAnswered} className="btn-primary">
              {pending ? "Submitting…" : "Submit answers"}
            </button>
            {!allAnswered ? <span className="text-sm text-[var(--text-faint)]">Answer every question to submit.</span> : null}
          </div>
        ) : null}

        {message ? (
          <p role="status" className="text-sm text-[var(--text-muted)]">{message}</p>
        ) : null}
      </section>
    </div>
  );
}
