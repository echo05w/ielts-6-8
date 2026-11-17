"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { submitReading } from "../reading-vocab-actions";
import type { ReadingPassage } from "@/lib/reading-passages";

type Result = { correct: number; total: number; answers: { id: string; given: string; isCorrect: boolean }[] } | null;

export function ReadingForm({
  day,
  passage,
  done,
  result,
  scorePercent,
}: {
  day: number;
  passage: ReadingPassage;
  done: boolean;
  result: Result;
  scorePercent: number | null;
}) {
  const router = useRouter();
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
          <p key={i} className="leading-relaxed text-[var(--text)]">{p}</p>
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
                  <p className={`text-sm ${given.isCorrect ? "text-[var(--success)]" : "text-[var(--danger)]"}`}>
                    {given.isCorrect ? "Correct. " : "Incorrect. "}
                    {q.explanation}
                  </p>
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
