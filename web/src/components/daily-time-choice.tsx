"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setDailyHours } from "@/app/(app)/profile/hours-actions";

const OPTIONS = [
  { hours: 1, title: "1 hour a day", detail: "Focus skill 30 min, speaking 20 min, vocabulary 10 min." },
  { hours: 2, title: "2 hours a day", detail: "Focus skill 55 min, speaking 45 min, vocabulary 20 min." },
] as const;

/** Lets a learner choose a 1-hour or 2-hour daily plan. Used on the dashboard, day page and profile. */
export function DailyTimeChoice({ current, ask }: { current: 1 | 2 | null; ask?: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [message, setMessage] = useState("");

  function choose(hours: number) {
    setMessage("");
    start(async () => {
      const r = await setDailyHours(hours);
      setMessage(r.ok ? "Saved. Your plan now matches." : r.message);
      if (r.ok) router.refresh();
    });
  }

  return (
    <section className="card p-5 md:p-6" aria-labelledby="daily-time-heading">
      <p className="eyebrow">{ask ? "Choose your plan" : "Daily study time"}</p>
      <h2 id="daily-time-heading" className="mt-1 text-lg font-semibold">
        {ask ? "How long can you study each day?" : "How long do you study each day?"}
      </h2>
      <p className="mt-1 text-sm text-[var(--text-muted)]">
        Both plans have the same three parts every day, and a day is finished when all three are done. You can change this
        any time; it applies to days you have not finished yet.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {OPTIONS.map((o) => {
          const active = current === o.hours;
          return (
            <button
              key={o.hours}
              type="button"
              disabled={pending}
              onClick={() => choose(o.hours)}
              aria-pressed={active}
              className={`rounded-xl border p-4 text-left transition-colors ${
                active ? "border-[var(--accent)] bg-[var(--accent-soft)]" : "border-[var(--border)] hover:bg-[var(--surface)]"
              }`}
            >
              <span className="block font-medium">
                {o.title}
                {active ? <span className="ml-2 text-xs text-[var(--accent)]">Your plan</span> : null}
              </span>
              <span className="mt-1 block text-sm text-[var(--text-muted)]">{o.detail}</span>
            </button>
          );
        })}
      </div>
      {message ? (
        <p className="mt-3 text-sm text-[var(--text-muted)]" role="status">
          {message}
        </p>
      ) : null}
    </section>
  );
}
