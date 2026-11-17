"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { saveWritingDraft, submitWriting } from "../actions";
import { countWords } from "@/lib/writing-prompts";

type Props = {
  day: number;
  minWords: number;
  initialBody: string;
  initialSeconds: number;
};

const AUTOSAVE_MS = 2000;

function fmt(total: number) {
  const m = Math.floor(total / 60).toString().padStart(2, "0");
  const s = Math.floor(total % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

export function WritingEditor({ day, minWords, initialBody, initialSeconds }: Props) {
  const [body, setBody] = useState(initialBody);
  const [savedSeconds, setSavedSeconds] = useState(initialSeconds);
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dirty = useRef(false);
  const latest = useRef({ body, seconds: initialSeconds });

  const words = countWords(body);
  const totalSeconds = savedSeconds + sessionSeconds;

  // Work timer: counts only while the page is visible.
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") setSessionSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    latest.current = { body, seconds: totalSeconds };
  });

  // Autosave after a pause in typing, and once more when leaving the page.
  useEffect(() => {
    if (!dirty.current) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => save(), AUTOSAVE_MS);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [body]);

  useEffect(() => {
    const flush = () => {
      if (dirty.current) void save();
    };
    window.addEventListener("pagehide", flush);
    return () => window.removeEventListener("pagehide", flush);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function save() {
    if (!dirty.current) return;
    setStatus("saving");
    const snapshot = latest.current;
    const res = await saveWritingDraft(day, snapshot.body, snapshot.seconds);
    if (res.ok) {
      dirty.current = false;
      setSavedSeconds(snapshot.seconds);
      setSessionSeconds(0);
      setStatus("saved");
    } else {
      setStatus("error");
      setMessage(res.message);
    }
  }

  function onChange(value: string) {
    dirty.current = true;
    setBody(value);
    setStatus("idle");
  }

  function submit() {
    if (timer.current) clearTimeout(timer.current);
    setMessage("");
    startTransition(async () => {
      const res = await submitWriting(day, body, totalSeconds);
      setMessage(res.message);
      if (res.ok) {
        dirty.current = false;
        setStatus("saved");
      }
    });
  }

  const enoughWords = words >= minWords;
  const submitted = message.startsWith("Submitted");

  return (
    <section className="card space-y-4 p-5 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <span className="text-[var(--text-muted)]">
          Time on task <span className="font-medium text-[var(--text)]">{fmt(totalSeconds)}</span>
        </span>
        <span className={enoughWords ? "text-[var(--success)]" : "text-[var(--text-muted)]"}>
          {words} words · minimum {minWords}
        </span>
      </div>

      <label htmlFor="draft" className="sr-only">Your answer</label>
      <textarea
        id="draft"
        value={body}
        onChange={(e) => onChange(e.target.value)}
        onBlur={() => save()}
        disabled={submitted}
        rows={16}
        spellCheck
        className="input min-h-[360px] resize-y text-base leading-relaxed"
        placeholder="Plan briefly, then write your answer in full sentences."
      />

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={submit} disabled={pending || submitted || !enoughWords} className="btn-primary">
          {pending ? "Submitting…" : "Submit writing"}
        </button>
        <span role="status" aria-live="polite" className="text-sm text-[var(--text-muted)]">
          {status === "saving" && "Saving…"}
          {status === "saved" && "Draft saved"}
          {status === "error" && <span className="text-[var(--danger)]">{message || "Save failed. Your text is still here; try again."}</span>}
          {status === "idle" && (dirty.current ? "Unsaved changes" : "")}
        </span>
      </div>

      {message && status !== "error" ? (
        <p className={`text-sm ${submitted ? "text-[var(--success)]" : "text-[var(--danger)]"}`}>{message}</p>
      ) : null}
    </section>
  );
}
