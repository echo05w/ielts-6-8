"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { completeVocabulary, setVocabStatus } from "../reading-vocab-actions";
import type { VocabItem } from "@/lib/vocabulary-items";

type Status = "new" | "learned" | "difficult";

export function VocabularyList({
  day,
  words,
  initialStatus,
  completed,
}: {
  day: number;
  words: VocabItem[];
  initialStatus: Record<string, Status>;
  completed: boolean;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<Record<string, Status>>(initialStatus);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  const rated = words.filter((w) => (status[w.id] ?? "new") !== "new").length;

  function mark(id: string, value: "learned" | "difficult") {
    const previous = status[id];
    setStatus((s) => ({ ...s, [id]: value }));
    startTransition(async () => {
      const res = await setVocabStatus(id, value);
      if (!res.ok) {
        setStatus((s) => ({ ...s, [id]: previous ?? "new" }));
        setMessage(res.message);
      }
    });
  }

  function complete() {
    setMessage("");
    startTransition(async () => {
      const res = await completeVocabulary(day, 0);
      setMessage(res.message);
      if (res.ok) router.refresh();
    });
  }

  return (
    <section className="space-y-4">
      {words.map((w) => {
        const s = status[w.id] ?? "new";
        return (
          <article key={w.id} data-bob-word={w.word} className="card space-y-3 p-5 md:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-2xl font-semibold tracking-tight">{w.word}</h2>
              <span className="text-xs uppercase tracking-wider text-[var(--text-faint)]">{w.partOfSpeech}</span>
            </div>
            <p>{w.definition}</p>
            <p className="text-sm italic text-[var(--text-muted)]">&ldquo;{w.example}&rdquo;</p>
            <p className="text-xs text-[var(--text-faint)]">Collocations: {w.collocations.join(" · ")}</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={completed || pending}
                aria-pressed={s === "learned"}
                onClick={() => mark(w.id, "learned")}
                className={s === "learned" ? "btn-primary text-sm" : "btn-ghost text-sm"}
              >
                Learned
              </button>
              <button
                type="button"
                disabled={completed || pending}
                aria-pressed={s === "difficult"}
                onClick={() => mark(w.id, "difficult")}
                className={s === "difficult" ? "btn-primary text-sm" : "btn-ghost text-sm"}
              >
                Difficult
              </button>
            </div>
          </article>
        );
      })}

      <div className="card flex flex-wrap items-center justify-between gap-4 p-5">
        {completed ? (
          <p className="text-[var(--success)]">Vocabulary for this day is completed.</p>
        ) : (
          <>
            <p className="text-sm text-[var(--text-muted)]">{rated} of {words.length} words rated</p>
            <button type="button" onClick={complete} disabled={pending || rated < words.length} className="btn-primary">
              Mark vocabulary complete
            </button>
          </>
        )}
      </div>
      {message ? <p role="status" className="text-sm text-[var(--text-muted)]">{message}</p> : null}
    </section>
  );
}
