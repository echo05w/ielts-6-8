"use client";

import { useEffect, useState, useTransition } from "react";
import { completeActivity } from "../actions";

const PREP_SECONDS = 60;
const SPEAK_SECONDS = 120;

type Phase = "ready" | "prep" | "speak" | "done";

function fmt(total: number) {
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

function tick(t: { phase: Phase; elapsed: number }): { phase: Phase; elapsed: number } {
  const elapsed = t.elapsed + 1;
  if (t.phase === "prep" && elapsed >= PREP_SECONDS) return { phase: "speak", elapsed: 0 };
  if (t.phase === "speak" && elapsed >= SPEAK_SECONDS) return { phase: "done", elapsed: 0 };
  return { ...t, elapsed };
}

/** Part 2 timers: 1 minute to prepare, 2 minutes to speak. Completion is saved only on button press. */
export function SpeakingTimer({ day }: { day: number }) {
  // Phase and elapsed time change together, so they live in one state value.
  const [timer, setTimer] = useState<{ phase: Phase; elapsed: number }>({ phase: "ready", elapsed: 0 });
  const { phase, elapsed } = timer;
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  // One tick per second while preparing or speaking; the tick itself moves to the next phase.
  useEffect(() => {
    if (phase !== "prep" && phase !== "speak") return;
    const id = setInterval(() => setTimer(tick), 1000);
    return () => clearInterval(id);
  }, [phase]);

  function start() {
    setMessage("");
    setTimer({ phase: "prep", elapsed: 0 });
  }

  function complete() {
    startTransition(async () => {
      // The speaking time is the full 2-minute allowance; the timer does not measure the learner's voice.
      const res = await completeActivity(day, "speaking", SPEAK_SECONDS);
      setMessage(res.message);
    });
  }

  const label =
    phase === "ready" ? "Ready" : phase === "prep" ? "Preparation" : phase === "speak" ? "Speak now" : "Time is up";
  const display =
    phase === "prep" ? fmt(PREP_SECONDS - elapsed) : phase === "speak" ? fmt(SPEAK_SECONDS - elapsed) : phase === "done" ? "0:00" : fmt(PREP_SECONDS);

  return (
    <section className="card p-5 md:p-6">
      <div className="flex flex-col items-start gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="eyebrow">{label}</p>
          <p className="mt-1 font-mono text-5xl font-semibold tabular-nums" aria-live="polite">
            {display}
          </p>
          <p className="mt-1 text-sm text-[var(--text-muted)]">1 minute to prepare, then up to 2 minutes speaking.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          {phase === "ready" || phase === "done" ? (
            <button type="button" onClick={start} className="btn-ghost">
              {phase === "done" ? "Restart timer" : "Start preparation"}
            </button>
          ) : null}
          {phase === "done" ? (
            <button type="button" onClick={complete} disabled={pending} className="btn-primary">
              {pending ? "Saving…" : "I completed the speaking task"}
            </button>
          ) : null}
        </div>
      </div>
      {message ? (
        <p role="status" className="mt-4 text-sm text-[var(--success)]">
          {message}
        </p>
      ) : null}
      <p className="mt-3 text-xs text-[var(--text-faint)]">
        Completion is recorded only when you press the button. Recorded speaking time is the 2-minute allowance, not a measured duration.
      </p>
    </section>
  );
}
