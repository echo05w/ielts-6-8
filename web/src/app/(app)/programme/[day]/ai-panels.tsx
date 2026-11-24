"use client";

import { useEffect, useState, useTransition } from "react";
import type { SpeakingAiFeedback, VocabularyAiHelp, WritingAiFeedback } from "@/lib/ai/feedback";
import { requestSpeakingFeedback, requestVocabularyHelp, requestWritingFeedback } from "./ai-actions";

const LABEL = "Automated AI feedback (Google Gemini) · may contain mistakes · not an official IELTS result";

function Badge() {
  return (
    <span className="rounded-md border border-[var(--border)] px-2 py-0.5 text-xs text-[var(--text-muted)]">
      AI · automated
    </span>
  );
}

function ErrorLine({ message }: { message: string }) {
  return message ? (
    <p role="alert" className="mt-3 text-sm text-[var(--danger)]">
      {message}
    </p>
  ) : null;
}

function Criteria({ items }: { items: { name: string; comment: string }[] }) {
  return (
    <dl className="mt-4 space-y-3">
      {items.map((c) => (
        <div key={c.name} className="text-sm">
          <dt className="font-medium">{c.name}</dt>
          <dd className="mt-0.5 text-[var(--text-muted)]">{c.comment}</dd>
        </div>
      ))}
    </dl>
  );
}

function List({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div className="mt-4">
      <p className="text-sm font-medium">{title}</p>
      <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-[var(--text-muted)]">
        {items.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
    </div>
  );
}

function Privacy({ what }: { what: string }) {
  return (
    <p className="mt-3 text-xs text-[var(--text-faint)]">
      Pressing the button sends {what} to Google&apos;s Gemini API to generate this feedback. {LABEL}.
    </p>
  );
}

// ---------- writing ----------

export function AiWritingFeedback({
  day,
  hasSubmission,
  initial,
}: {
  day: number;
  hasSubmission: boolean;
  initial: WritingAiFeedback | null;
}) {
  const [fb, setFb] = useState<WritingAiFeedback | null>(initial);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function run() {
    setError("");
    start(async () => {
      const res = await requestWritingFeedback(day);
      if (res.ok) setFb(res.feedback);
      else setError(res.message);
    });
  }

  return (
    <section className="card p-5 md:p-6" aria-labelledby="ai-writing-title">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="ai-writing-title" className="eyebrow">
          AI feedback on your submitted answer
        </h2>
        <Badge />
      </div>

      {fb ? (
        <div aria-live="polite">
          <p className="mt-3 text-sm">
            <span className="font-medium">Estimated band range: {fb.bandLow.toFixed(1)}–{fb.bandHigh.toFixed(1)}</span>{" "}
            <span className="text-[var(--text-faint)]">(an AI estimate from one answer, not an official score)</span>
          </p>
          <p className="mt-2 text-sm text-[var(--text-muted)]">{fb.summary}</p>
          <Criteria items={fb.criteria} />
          <List title="Strengths" items={fb.strengths} />
          <List title="What to improve next" items={fb.improvements} />
          {fb.corrections.length > 0 ? (
            <div className="mt-4">
              <p className="text-sm font-medium">Suggested corrections</p>
              <ul className="mt-1 space-y-2 text-sm">
                {fb.corrections.map((c) => (
                  <li key={c.original} className="rounded-md border border-[var(--border)] p-2.5">
                    <p className="text-[var(--text-muted)] line-through decoration-[var(--danger)]">{c.original}</p>
                    <p className="mt-1">{c.suggestion}</p>
                    {c.reason ? <p className="mt-1 text-xs text-[var(--text-faint)]">{c.reason}</p> : null}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <p className="mt-4 text-xs text-[var(--text-faint)]">{LABEL}. Saved to your account only.</p>
        </div>
      ) : (
        <>
          <p className="mt-3 text-sm text-[var(--text-muted)]">
            {hasSubmission
              ? "Get comments on the four writing criteria, suggested corrections and an estimated band range."
              : "Submit your answer first. AI feedback is given on submitted answers only."}
          </p>
          <button type="button" onClick={run} disabled={!hasSubmission || pending} className="btn-primary mt-4">
            {pending ? "Asking Gemini… (up to 30 s)" : "Get AI feedback"}
          </button>
          <ErrorLine message={error} />
          <Privacy what="your submitted answer and the task prompt" />
        </>
      )}
    </section>
  );
}

// ---------- speaking ----------

export function AiSpeakingFeedback({ day, minWords }: { day: number; minWords: number }) {
  const [notes, setNotes] = useState("");
  const [fb, setFb] = useState<SpeakingAiFeedback | null>(null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const words = notes.trim() ? notes.trim().split(/\s+/).length : 0;

  // The recorder on the same page hands over its transcript here.
  useEffect(() => {
    const on = (e: Event) => {
      const text = (e as CustomEvent<string>).detail;
      if (typeof text === "string") setNotes(text.slice(0, 4000));
    };
    window.addEventListener("speaking-transcript", on);
    return () => window.removeEventListener("speaking-transcript", on);
  }, []);

  function run() {
    setError("");
    start(async () => {
      const res = await requestSpeakingFeedback(day, notes);
      if (res.ok) setFb(res.feedback);
      else setError(res.message);
    });
  }

  return (
    <section className="card p-5 md:p-6" aria-labelledby="ai-speaking-title">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="ai-speaking-title" className="eyebrow">
          AI comments on what you said
        </h2>
        <Badge />
      </div>
      <p className="mt-3 text-sm text-[var(--text-muted)]">
        Use the recorder above, or type what you said (or paste your phone&apos;s voice-typing). These notes are not
        saved. Pronunciation cannot be judged from text.
      </p>
      <label htmlFor="ai-speaking-notes" className="sr-only">
        What you said
      </label>
      <textarea
        id="ai-speaking-notes"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        maxLength={4000}
        rows={6}
        className="mt-3 w-full rounded-lg border border-[var(--border)] bg-transparent p-3 text-sm"
        placeholder="I'd like to talk about…"
      />
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <button type="button" onClick={run} disabled={pending || words < minWords} className="btn-primary">
          {pending ? "Asking Gemini…" : "Get AI comments"}
        </button>
        <span className="text-xs text-[var(--text-faint)]">
          {words} words{words < minWords ? ` · at least ${minWords} needed` : ""}
        </span>
      </div>
      <ErrorLine message={error} />
      {fb ? (
        <div aria-live="polite" className="mt-4 border-t border-[var(--border)] pt-4">
          <p className="text-sm text-[var(--text-muted)]">{fb.summary}</p>
          <Criteria items={fb.criteria} />
          <List title="Useful language for this topic" items={fb.usefulLanguage} />
          <List title="Outline of a stronger answer" items={fb.improvedOutline} />
        </div>
      ) : null}
      <Privacy what="your typed notes and the cue card" />
    </section>
  );
}

// ---------- vocabulary ----------

export function AiVocabularyHelper({ day, initial }: { day: number; initial: VocabularyAiHelp | null }) {
  const [help, setHelp] = useState<VocabularyAiHelp | null>(initial);
  const [error, setError] = useState("");
  const [shown, setShown] = useState<Record<string, boolean>>({});
  const [pending, start] = useTransition();

  function run() {
    setError("");
    start(async () => {
      const res = await requestVocabularyHelp(day);
      if (res.ok) setHelp(res.feedback);
      else setError(res.message);
    });
  }

  return (
    <section className="card p-5 md:p-6" aria-labelledby="ai-vocab-title">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="ai-vocab-title" className="eyebrow">
          AI practice for today&apos;s words
        </h2>
        <Badge />
      </div>
      {help ? (
        <ul className="mt-4 space-y-4" aria-live="polite">
          {help.words.map((w) => (
            <li key={w.wordId} className="text-sm">
              <p className="font-medium">{w.word}</p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-[var(--text-muted)]">
                {w.examples.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
              {w.quiz.sentence ? (
                <p className="mt-2">
                  Check: {w.quiz.sentence}{" "}
                  {shown[w.wordId] ? (
                    <span className="font-medium text-[var(--success)]">{w.quiz.answer}</span>
                  ) : (
                    <button
                      type="button"
                      className="text-[var(--accent)] underline"
                      onClick={() => setShown((s) => ({ ...s, [w.wordId]: true }))}
                    >
                      Show answer
                    </button>
                  )}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <>
          <p className="mt-3 text-sm text-[var(--text-muted)]">
            Two extra example sentences and a gap-fill check for each of the five words.
          </p>
          <button type="button" onClick={run} disabled={pending} className="btn-primary mt-4">
            {pending ? "Asking Gemini…" : "Generate practice"}
          </button>
          <ErrorLine message={error} />
        </>
      )}
      <Privacy what="today's five words and their definitions" />
    </section>
  );
}
