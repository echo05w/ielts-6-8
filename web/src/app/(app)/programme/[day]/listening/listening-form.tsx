"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { submitListening } from "../listening-actions";
import { TranscriptPlayer } from "./voice-player";
import type { ListeningCoach } from "@/lib/listening-evidence";

type Question = { id: string; text: string; options: string[] };
type Result = { correct: number; total: number; answers: { id: string; given: string; isCorrect: boolean }[] } | null;

function CoachBox({ coach, id, onShow }: { coach: ListeningCoach | null; id: string; onShow: (line: number) => void }) {
  const c = coach?.questions[id];
  if (!c) return null;
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3 text-sm">
      {c.evidence ? (
        <>
          <p className="text-[var(--text-faint)]">
            Where you hear it · line {c.evidence.line + 1} ({c.evidence.speaker})
          </p>
          <p className="mt-1">&ldquo;{c.evidence.text}&rdquo;</p>
          <button type="button" onClick={() => onShow(c.evidence!.line)} className="mt-2 text-xs underline">
            Show in the transcript
          </button>
        </>
      ) : (
        <p className="text-[var(--text-muted)]">No single line matched. Read the transcript below for the part about this question.</p>
      )}
      <p className="mt-2 text-[var(--text-muted)]">
        <span className="font-medium text-[var(--text)]">Next time: </span>
        {c.tip}
      </p>
    </div>
  );
}

export function ListeningForm({
  day,
  set,
  transcript,
  canSubmit,
  done,
  result,
  coach,
  scorePercent,
  correctAnswers,
  explanations,
  gaps,
  gapAnswers,
}: {
  day: number;
  set: { questions: Question[] };
  transcript: string[] | null;
  canSubmit: boolean;
  done: boolean;
  result: Result;
  coach: ListeningCoach | null;
  scorePercent: number | null;
  correctAnswers: Record<string, number> | null;
  explanations: Record<string, string> | null;
  gaps: { id: string; text: string }[];
  gapAnswers: Record<string, string> | null;
}) {
  const router = useRouter();
  const [highlight, setHighlight] = useState<number | null>(null);
  function showLine(line: number) {
    setHighlight(line);
    requestAnimationFrame(() => document.getElementById("evidence-line")?.scrollIntoView({ behavior: "smooth", block: "center" }));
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

  const [gapVals, setGapVals] = useState<Record<string, string>>({});
  const allAnswered = set.questions.every((q) => answers[q.id] !== undefined);

  function submit() {
    setMessage("");
    startTransition(async () => {
      const res = await submitListening(day, { ...answers, ...gapVals }, seconds);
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
                  <div className="space-y-2">
                    <p className={`text-sm ${given.isCorrect ? "text-[var(--success)]" : "text-[var(--danger)]"}`}>
                      {given.isCorrect ? "Correct. " : `Incorrect. The answer is "${q.options[correct ?? 0]}". `}
                      {explanations[q.id]}
                    </p>
                    <CoachBox coach={coach} id={q.id} onShow={showLine} />
                  </div>
                ) : null}
              </li>
            );
          })}
        </ol>

        {gaps.length > 0 ? (
          <div className="space-y-4 border-t border-[var(--border)] pt-6">
            <div>
              <p className="font-medium">Complete the sentences</p>
              <p className="text-sm text-[var(--text-muted)]">
                Write the missing detail (a number, price or time). Numbers can be written as digits or words. Leaving a blank is allowed.
              </p>
            </div>
            <ol className="space-y-4" start={set.questions.length + 1}>
              {gaps.map((g, gi) => {
                const given = done ? result?.answers.find((a) => a.id === g.id) : undefined;
                return (
                  <li key={g.id} className="space-y-2 text-sm">
                    <label htmlFor={g.id} className="block">
                      <span className="font-medium">{set.questions.length + gi + 1}.</span> {g.text}
                    </label>
                    <input
                      id={g.id}
                      className="input max-w-xs"
                      maxLength={40}
                      autoComplete="off"
                      disabled={done}
                      value={done ? given?.given ?? "" : gapVals[g.id] ?? ""}
                      onChange={(e) => setGapVals((v) => ({ ...v, [g.id]: e.target.value }))}
                    />
                    {done && given ? (
                      <div className="space-y-2">
                        <p className={given.isCorrect ? "text-[var(--success)]" : "text-[var(--danger)]"}>
                          {given.isCorrect ? "Correct." : `Incorrect. The answer is "${gapAnswers?.[g.id] ?? ""}".`}
                        </p>
                        <CoachBox coach={coach} id={g.id} onShow={showLine} />
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ol>
          </div>
        ) : null}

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
          <TranscriptPlayer lines={transcript} highlight={highlight} />
        </section>
      ) : null}
    </div>
  );
}
