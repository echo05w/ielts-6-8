"use client";

import { useState, useTransition } from "react";
import { gradeMistakeAction, gradeWordAction } from "./actions";

export type ReviewCard =
  | { type: "mistake"; id: string; prompt: string; answer: string; extra: string; label: string }
  | { type: "word"; id: string; prompt: string; answer: string; extra: string; label: string; word?: string };

export function ReviewSession({ cards }: { cards: ReviewCard[] }) {
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(false);
  const [right, setRight] = useState(0);
  const [pending, startTransition] = useTransition();

  if (cards.length === 0) {
    return <p className="card p-6 text-[var(--text-muted)]">Nothing is due. Mistakes from reading and listening, and words you marked difficult, appear here automatically.</p>;
  }
  if (i >= cards.length) {
    return (
      <section className="card space-y-2 p-6">
        <p className="text-lg font-semibold">Review finished</p>
        <p className="text-sm text-[var(--text-muted)]">
          You knew {right} of {cards.length}. Items you got right come back after a longer gap; the others return tomorrow.
        </p>
      </section>
    );
  }
  const c = cards[i];

  function grade(gotIt: boolean) {
    startTransition(async () => {
      if (c.type === "mistake") await gradeMistakeAction(c.id, gotIt);
      else await gradeWordAction(c.id, gotIt);
      if (gotIt) setRight((r) => r + 1);
      setShown(false);
      setI((n) => n + 1);
    });
  }

  return (
    <section data-bob-word={c.type === "word" ? c.word : undefined} className="card space-y-5 p-5 md:p-6">
      <div className="flex items-center justify-between text-sm text-[var(--text-muted)]">
        <span className="eyebrow">{c.label}</span>
        <span>
          {i + 1} / {cards.length}
        </span>
      </div>
      <p className="text-lg font-medium leading-relaxed">{c.prompt}</p>
      {shown ? (
        <div className="space-y-4">
          <div className="rounded-xl bg-[var(--accent-soft)] p-4">
            <p className="font-semibold">{c.answer}</p>
            {c.extra ? <p className="mt-1 text-sm text-[var(--text-muted)]">{c.extra}</p> : null}
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn-primary" disabled={pending} onClick={() => grade(true)}>
              Got it
            </button>
            <button type="button" className="btn-ghost" disabled={pending} onClick={() => grade(false)}>
              Again
            </button>
          </div>
        </div>
      ) : (
        <div>
          <p className="mb-3 text-sm text-[var(--text-faint)]">Say or write your answer first, then check.</p>
          <button type="button" className="btn-primary" onClick={() => setShown(true)}>
            Show answer
          </button>
        </div>
      )}
    </section>
  );
}
