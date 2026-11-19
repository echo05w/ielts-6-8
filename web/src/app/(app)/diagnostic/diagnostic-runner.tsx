"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { submitDiagnostic } from "./actions";
import { countWords } from "@/lib/writing-prompts";
import { WritingFeedbackPanel } from "../programme/[day]/writing/writing-feedback-panel";

type ReadingQ = { id: string; type: "tfng" | "mcq"; text: string; options?: string[] };
type ListeningQ = { id: string; text: string; options: string[] };

type Props = {
  formId: string;
  reading: { title: string; paragraphs: string[]; questions: ReadingQ[] };
  listening: { title: string; audioSrc: string; questions: ListeningQ[] } | null;
  writing: { prompt: string; minWords: number; task: "task1" | "task2" };
};

const TFNG = ["TRUE", "FALSE", "NOT GIVEN"];

export function DiagnosticRunner({ formId, reading, listening, writing }: Props) {
  const router = useRouter();
  const [readingAnswers, setReadingAnswers] = useState<Record<string, string>>({});
  const [listeningAnswers, setListeningAnswers] = useState<Record<string, string>>({});
  const [body, setBody] = useState("");
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  const readingDone = reading.questions.every((q) => readingAnswers[q.id] !== undefined);
  const listeningDone = !listening || listening.questions.every((q) => listeningAnswers[q.id] !== undefined);
  const words = countWords(body);

  function submit() {
    setMessage("");
    startTransition(async () => {
      try {
        const res = await submitDiagnostic(formId, readingAnswers, listening ? listeningAnswers : null, body);
        setMessage(res.message);
        if (res.ok) {
          router.refresh();
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      } catch {
        setMessage("Could not reach the server. Your answers are still here; please try again.");
      }
    });
  }

  return (
    <div className="space-y-8">
      {/* 1. Reading */}
      <section className="card space-y-5 p-5 md:p-6" aria-labelledby="diag-reading">
        <div>
          <p className="eyebrow">Part 1 · Reading · about 15 minutes</p>
          <h2 id="diag-reading" className="mt-2 text-xl font-semibold">{reading.title}</h2>
        </div>
        <div className="space-y-4 leading-relaxed">
          {reading.paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
        <ol className="space-y-6 border-t border-[var(--border)] pt-5">
          {reading.questions.map((q, i) => {
            const options = q.type === "tfng" ? TFNG : (q.options ?? []);
            return (
              <li key={q.id}>
                <fieldset className="space-y-2">
                  <legend className="font-medium">
                    {i + 1}. {q.text}
                  </legend>
                  {options.map((opt, idx) => {
                    const value = q.type === "tfng" ? opt : String(idx);
                    return (
                      <label key={opt} className="flex cursor-pointer items-start gap-2 text-sm">
                        <input
                          type="radio"
                          name={q.id}
                          value={value}
                          checked={readingAnswers[q.id] === value}
                          onChange={() => setReadingAnswers((a) => ({ ...a, [q.id]: value }))}
                          className="mt-1"
                        />
                        <span>{opt}</span>
                      </label>
                    );
                  })}
                </fieldset>
              </li>
            );
          })}
        </ol>
      </section>

      {/* 2. Listening */}
      <section className="card space-y-5 p-5 md:p-6" aria-labelledby="diag-listening">
        <div>
          <p className="eyebrow">Part 2 · Listening · about 10 minutes</p>
          <h2 id="diag-listening" className="mt-2 text-xl font-semibold">
            {listening ? listening.title : "Listening"}
          </h2>
        </div>
        {listening ? (
          <>
            <p className="text-sm text-[var(--text-muted)]">Play the recording once or twice, then answer.</p>
            <audio controls preload="none" src={listening.audioSrc} className="w-full" />
            <ol className="space-y-6">
              {listening.questions.map((q, i) => (
                <li key={q.id}>
                  <fieldset className="space-y-2">
                    <legend className="font-medium">
                      {i + 1}. {q.text}
                    </legend>
                    {q.options.map((opt, idx) => (
                      <label key={opt} className="flex cursor-pointer items-start gap-2 text-sm">
                        <input
                          type="radio"
                          name={q.id}
                          value={String(idx)}
                          checked={listeningAnswers[q.id] === String(idx)}
                          onChange={() => setListeningAnswers((a) => ({ ...a, [q.id]: String(idx) }))}
                          className="mt-1"
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </fieldset>
                </li>
              ))}
            </ol>
          </>
        ) : (
          <p className="text-sm text-[var(--text-muted)]">
            The recording for this diagnostic has not been added yet, so listening is skipped. Your estimate will be
            based on reading only, and will say so.
          </p>
        )}
      </section>

      {/* 3. Writing */}
      <section className="card space-y-4 p-5 md:p-6" aria-labelledby="diag-writing">
        <div>
          <p className="eyebrow">Part 3 · Writing Task 2 · about 40 minutes</p>
          <h2 id="diag-writing" className="mt-2 text-xl font-semibold">Write an essay</h2>
        </div>
        <p className="whitespace-pre-line leading-relaxed">{writing.prompt}</p>
        <p className="text-sm text-[var(--text-muted)]">
          Aim for at least {writing.minWords} words. Writing is not turned into a band: you get automated checks only.
        </p>
        <label htmlFor="diag-body" className="sr-only">Your essay</label>
        <textarea
          id="diag-body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={14}
          spellCheck
          className="input min-h-[300px] resize-y text-base leading-relaxed"
          placeholder="Plan briefly, then write your answer in full sentences."
        />
        <p className={`text-sm ${words >= writing.minWords ? "text-[var(--success)]" : "text-[var(--text-muted)]"}`}>
          {words} words · minimum {writing.minWords}
        </p>
        {words > 0 ? (
          <details className="rounded-xl border border-[var(--border)]">
            <summary className="cursor-pointer select-none px-4 py-3 text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text)]">
              Automated checks while you write
            </summary>
            <div className="border-t border-[var(--border)]">
              <WritingFeedbackPanel text={body} task={writing.task} minWords={writing.minWords} title="Live checks" bare />
            </div>
          </details>
        ) : null}
      </section>

      <section className="card space-y-3 p-5 md:p-6">
        <button
          type="button"
          onClick={submit}
          disabled={pending || !readingDone || !listeningDone}
          className="btn-primary"
        >
          {pending ? "Saving…" : "Finish and see my estimate"}
        </button>
        {!readingDone || !listeningDone ? (
          <p className="text-sm text-[var(--text-faint)]">
            Answer every {!readingDone ? "reading" : "listening"} question to finish.
          </p>
        ) : null}
        {words < writing.minWords ? (
          <p className="text-sm text-[var(--text-faint)]">
            You can finish with a short essay, but the writing checks will show it as under the minimum.
          </p>
        ) : null}
        {message ? (
          <p role="status" className="text-sm text-[var(--text-muted)]">
            {message}
          </p>
        ) : null}
      </section>
    </div>
  );
}
