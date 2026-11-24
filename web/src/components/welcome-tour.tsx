"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const KEY = "ielts-tour-v1";

const SLIDES = [
  {
    kanji: "道",
    title: "Welcome to the way",
    body: "180 days, two hours a day. Each day has three parts: a spotlight skill (55 min), speaking (45 min) and vocabulary (20 min).",
  },
  {
    kanji: "転",
    title: "The spotlight turns",
    body: "Day 1 Reading, day 2 Listening, day 3 Writing, then it repeats. Speaking and vocabulary happen every day. Open START LEARNING on the dashboard: today's plan has step-by-step minutes.",
  },
  {
    kanji: "復",
    title: "Nothing is lost",
    body: "Wrong answers and essay corrections go into your mistake notebook and come back at 1, 2, 4, 8, 16 and 32 days. Five minutes of Review mistakes a day is enough. Every 12 days or so, take a Mock test.",
  },
  {
    kanji: "文",
    title: "Take it to Telegram",
    body: "On your Profile tap Connect Telegram, then send the code to @ielts_6to8_coach_bot. You get quizzes, essay and voice-note feedback, a daily reminder and a weekly report. Scores are practice estimates, never official IELTS results.",
  },
];

export function WelcomeTour() {
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);

  useEffect(() => {
    try {
      if (!localStorage.getItem(KEY)) {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after mount
        setOpen(true);
      }
    } catch {
      /* storage blocked: skip the automatic tour */
    }
  }, []);

  function close() {
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      /* ignore */
    }
    setOpen(false);
    setI(0);
  }

  const s = SLIDES[i];
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setI(0);
          setOpen(true);
        }}
        className="text-sm text-[var(--text-muted)] underline"
      >
        Show the welcome tour
      </button>
      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Welcome tour">
          <div className="card relative w-full max-w-md overflow-hidden p-6">
            <span className="kanji pointer-events-none absolute -right-3 -top-8 text-[10rem] text-[var(--accent)] opacity-[0.1]" aria-hidden>
              {s.kanji}
            </span>
            <p className="eyebrow">
              {i + 1} of {SLIDES.length}
            </p>
            <h2 className="display relative mt-2 text-2xl font-bold">{s.title}</h2>
            <p className="relative mt-3 text-[var(--text-muted)]">{s.body}</p>
            <div className="relative mt-6 flex items-center justify-between gap-3">
              <button type="button" className="text-sm text-[var(--text-muted)] underline" onClick={close}>
                Skip
              </button>
              <div className="flex gap-2">
                {i > 0 ? (
                  <button type="button" className="btn-ghost" onClick={() => setI(i - 1)}>
                    Back
                  </button>
                ) : null}
                {i < SLIDES.length - 1 ? (
                  <button type="button" className="btn-primary" onClick={() => setI(i + 1)}>
                    Next
                  </button>
                ) : (
                  <Link href="/profile" className="btn-primary" onClick={close}>
                    Set start date
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
