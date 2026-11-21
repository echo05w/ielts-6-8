"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { submitListening } from "../listening-actions";
import { TranscriptPlayer } from "./voice-player";

type Question = { id: string; text: string; options: string[] };
type Result = { correct: number; total: number; answers: { id: string; given: string; isCorrect: boolean }[] } | null;

export function ListeningForm({
  day,
  set,
  transcript,
  canSubmit,
  done,
  result,
  scorePercent,
  correctAnswers,
  explanations,
}: {
  day: number;
  set: { questions: Question[] };
  transcript: string[] | null;
  canSubmit: boolean;
  done: boolean;
  result: Result;
  scorePercent: number | null;
  correctAnswers: Record<string, number> | null;
  explanations: Record<string, string> | null;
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

  const allAnswered = set.questions.every((q) => answers[q.id] !== undefined);

  function submit() {
    setMessage("");
    startTransition(async () => {
      const res = await submitListening(day, answers, seconds);
      setMessage(res.message);
      if (res.ok) router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <section className="card space-y-6 p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="eyebrow">Questions</p>
          {!done ? (
            <span className="text-sm text-[var(--text-muted)]">
              Time {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
            </span>
          ) : null}
        </div>

        {done && result ? (
          <p className="text-lg font-semibold">
            Score: {result.correct} of {result.total} ({scorePercent}%). Objective practice score, not an official IELTS result.
          </p>
        ) : null}

        <ol className="space-y-6">
          {set.questions.map((q, i) => {
            const given = done ? result?.answers.find((a) => a.id === q.id) : undefined;
            const correct = correctAnswers?.[q.id];
            return (
              <li key={q.id} className="space-y-3">
                <p className="font-medium">
                  {i + 1}. {q.text}
                </p>
                <div className="space-y-2">
                  {q.options.map((opt, idx) => (
                    <label key={opt} className="flex cursor-pointer items-start gap-2 text-sm">
                      <input
                        type="radio"
                        name={q.id}
                        value={String(idx)}
                        disabled={done || !canSubmit}
                        checked={(done ? given?.given : answers[q.id]) === String(idx)}
                        onChange={() => setAnswers((a) => ({ ...a, [q.id]: String(idx) }))}
                        className="mt-1"
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
                {done && given && explanations ? (
                  <p className={`text-sm ${given.isCorrect ? "text-[var(--success)]" : "text-[var(--danger)]"}`}>
                    {given.isCorrect ? "Correct. " : `Incorrect. The answer is "${q.options[correct ?? 0]}". `}
                    {explanations[q.id]}
                  </p>
                ) : null}
              </li>
            );
          })}
        </ol>

        {!done ? (
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" onClick={submit} disabled={pending || !allAnswered || !canSubmit} className="btn-primary">
              {pending ? "Submitting…" : "Submit answers"}
            </button>
            {!canSubmit ? <span className="text-sm text-[var(--text-faint)]">Add the recording to unlock submission.</span> : null}
            {canSubmit && !allAnswered ? <span className="text-sm text-[var(--text-faint)]">Answer every question to submit.</span> : null}
          </div>
        ) : null}

        {message ? <p role="status" className="text-sm text-[var(--text-muted)]">{message}</p> : null}
      </section>

      {transcript ? (
        <section className="card space-y-3 p-5 md:p-6">
          <p className="eyebrow">Transcript</p>
          <p className="text-xs text-[var(--text-faint)]">Tap ▶ to replay a line, or &quot;slow&quot; to hear it slowly, then write it from memory (dictation) or repeat it (shadowing).</p>
          <TranscriptPlayer lines={transcript} />
        </section>
      ) : null}
    </div>
  );
}
