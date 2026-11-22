"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { VoicePlayer } from "../programme/[day]/listening/voice-player";
import { submitMock, type MockResult } from "./actions";

type RQ = { id: string; type: "tfng"; text: string } | { id: string; type: "mcq"; text: string; options: string[] };
type Passage = { id: string; title: string; paragraphs: string[]; questions: RQ[] };
type LSet = { id: string; title: string; lines: string[]; mp3: string; questions: { id: string; text: string; options: string[] }[] };

const TF = ["TRUE", "FALSE", "NOT GIVEN"];

export function MockForm({ n, passages, sets }: { n: number; passages: Passage[]; sets: LSet[] }) {
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [seconds, setSeconds] = useState(0);
  const [result, setResult] = useState<MockResult | null>(null);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (result?.ok) return;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [result]);

  const total = passages.reduce((s, p) => s + p.questions.length, 0) + sets.reduce((s, x) => s + x.questions.length, 0);
  const answered = Object.keys(answers).length;
  const set = (key: string, v: string) => setAnswers((a) => ({ ...a, [key]: v }));

  function submit() {
    setMessage("");
    startTransition(async () => {
      const r = await submitMock(n, answers, seconds);
      setResult(r);
      if (!r.ok) setMessage(r.message);
      else router.refresh();
    });
  }

  if (result?.ok) {
    return (
      <section className="card space-y-3 p-6">
        <p className="eyebrow">Result</p>
        <p className="text-2xl font-semibold">
          Estimated band {result.low}–{result.high}
        </p>
        <p className="text-sm text-[var(--text-muted)]">
          Reading {result.rc}/{result.rt} (about band {result.readingBand}) · Listening {result.lc}/{result.lt} (about band {result.listeningBand}). Practice estimate from
          reading and listening only, not an official IELTS result. Wrong answers were added to your mistake notebook.
        </p>
        <Link href="/review" className="btn-primary inline-block">
          Review my mistakes
        </Link>
      </section>
    );
  }

  return (
    <div className="space-y-8">
      <div className="card sticky top-2 z-10 flex flex-wrap items-center justify-between gap-3 p-3 text-sm">
        <span>
          Time {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")} of 90:00
        </span>
        <span>
          Answered {answered} of {total}
        </span>
      </div>

      <h2 className="text-xl font-semibold">Part 1: Reading</h2>
      {passages.map((p, pi) => (
        <section key={p.id} className="card space-y-5 p-5 md:p-6">
          <h3 className="text-lg font-semibold">
            Passage {pi + 1}: {p.title}
          </h3>
          <div className="space-y-3 text-sm leading-relaxed">
            {p.paragraphs.map((t, i) => (
              <p key={i}>{t}</p>
            ))}
          </div>
          <ol className="space-y-5 border-t border-[var(--border)] pt-5">
            {p.questions.map((q, qi) => {
              const key = `${p.id}:${q.id}`;
              const opts = q.type === "tfng" ? TF : q.options;
              return (
                <li key={key} className="space-y-2 text-sm">
                  <p className="font-medium">
                    {qi + 1}. {q.text}
                  </p>
                  {opts.map((o, oi) => {
                    const val = q.type === "tfng" ? o : String(oi);
                    return (
                      <label key={o} className="flex cursor-pointer items-start gap-2">
                        <input type="radio" name={key} className="mt-1" checked={answers[key] === val} onChange={() => set(key, val)} />
                        <span>{o}</span>
                      </label>
                    );
                  })}
                </li>
              );
            })}
          </ol>
        </section>
      ))}

      <h2 className="text-xl font-semibold">Part 2: Listening</h2>
      {sets.map((s, si) => (
        <section key={s.id} className="space-y-4">
          <p className="font-medium">
            Recording {si + 1}: {s.title}
          </p>
          <VoicePlayer lines={s.lines} mp3={s.mp3} strictOnce />
          <div className="card p-5 md:p-6">
            <ol className="space-y-5">
              {s.questions.map((q, qi) => {
                const key = `${s.id}:${q.id}`;
                return (
                  <li key={key} className="space-y-2 text-sm">
                    <p className="font-medium">
                      {qi + 1}. {q.text}
                    </p>
                    {q.options.map((o, oi) => (
                      <label key={o} className="flex cursor-pointer items-start gap-2">
                        <input type="radio" name={key} className="mt-1" checked={answers[key] === String(oi)} onChange={() => set(key, String(oi))} />
                        <span>{o}</span>
                      </label>
                    ))}
                  </li>
                );
              })}
            </ol>
          </div>
        </section>
      ))}

      <div className="flex flex-wrap items-center gap-4">
        <button type="button" className="btn-primary" disabled={pending} onClick={submit}>
          {pending ? "Scoring…" : "Submit mock test"}
        </button>
        {answered < total ? <span className="text-sm text-[var(--text-faint)]">{total - answered} unanswered (they count as wrong).</span> : null}
      </div>
      {message ? <p role="status" className="text-sm text-[var(--danger)]">{message}</p> : null}
    </div>
  );
}
