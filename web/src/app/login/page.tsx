import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { LoginButton } from "./login-button";
import { ScrollReveal } from "@/components/scroll-reveal";

export const metadata: Metadata = { title: "Sign in" };

const DISCIPLINES = [
  { kanji: "読", name: "Reading", line: "30 authored passages. Skim, answer under time, then hunt the paraphrase behind every miss." },
  { kanji: "聞", name: "Listening", line: "34 recordings with a different voice per speaker, one play, 30 seconds of reading time, then gap-fill." },
  { kanji: "書", name: "Writing", line: "Task 1 and Task 2 with automated checks and AI feedback. Every correction returns as a rewrite drill." },
  { kanji: "話", name: "Speaking", line: "Part 1, 2 and 3 every single day. Send voice notes to the Telegram bot and get an examiner-style report." },
];

const ROTATION = [
  { day: "Day 1", main: "Reading", kanji: "読" },
  { day: "Day 2", main: "Listening", kanji: "聞" },
  { day: "Day 3", main: "Writing", kanji: "書" },
];

const TOOLS = [
  { kanji: "復習", name: "Mistake notebook", line: "Every wrong answer and essay correction returns after 1, 2, 4, 8, 16 and 32 days." },
  { kanji: "試験", name: "Mock tests", line: "Reading and listening in one sitting, with an estimated band range. Never an official result." },
  { kanji: "文", name: "Telegram dojo", line: "Quizzes, essays, voice notes, reminders and a weekly report in your pocket." },
];

const PHASES = [
  ["Month 1–2", "Foundation", "Learn the question types and build the daily habit."],
  ["Month 3–4", "Build", "Longer passages, faster listening, full essays under time."],
  ["Month 5", "Sharpen", "Error notebook, mock tests, speaking examiner drills."],
  ["Month 6", "Mastery", "Exam simulations and the final readiness check."],
];

const delay = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;

  return (
    <main className="stage">
      <ScrollReveal />

      {/* top bar with scroll progress */}
      <header className="fixed inset-x-0 top-0 z-30 border-b border-[var(--border)] bg-[color-mix(in_srgb,var(--bg)_82%,transparent)] backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <a href="#top" className="display text-lg font-bold tracking-tight">
            IELTS <span className="text-[var(--accent)]">6 → 8</span>
          </a>
          <nav className="hidden gap-6 text-sm text-[var(--text-muted)] md:flex" aria-label="Sections">
            <a href="#path" className="hover:text-[var(--text)]">The way</a>
            <a href="#disciplines" className="hover:text-[var(--text)]">Disciplines</a>
            <a href="#day" className="hover:text-[var(--text)]">Your day</a>
            <a href="#tools" className="hover:text-[var(--text)]">Tools</a>
          </nav>
          <a href="#enter" className="btn-primary !px-4 !py-2 text-sm">Enter</a>
        </div>
        <div className="scroll-progress h-[2px] bg-[var(--accent)]" aria-hidden />
      </header>

      {/* 1. Hero */}
      <section id="top" className="grain relative flex min-h-dvh items-center overflow-hidden px-4 pt-20">
        <div className="sun parallax-slow -right-24 top-[12%] h-[70vmin] w-[70vmin] max-h-[640px] max-w-[640px]" aria-hidden />
        <div className="kanji pointer-events-none absolute -bottom-10 -left-4 select-none text-[34vmin] text-[var(--text)] opacity-[0.05]" aria-hidden>
          道
        </div>
        <div className="parallax-fade relative mx-auto w-full max-w-6xl">
          <p className="eyebrow reveal">Private membership · six months · 180 days</p>
          <h1 className="reveal mt-4 text-5xl font-bold leading-[1.05] sm:text-7xl md:text-8xl" style={delay(120)}>
            The way from
            <br />
            <span className="stroke">band 6</span> to <span className="text-[var(--accent)]">band 8</span>
          </h1>
          <p className="reveal mt-6 max-w-xl text-lg text-[var(--text-muted)]" style={delay(260)}>
            Two focused hours a day. One discipline in the spotlight, speaking every day, vocabulary to close. No shortcuts, only repetition done well.
          </p>
          <div className="reveal mt-8 flex flex-wrap items-center gap-4" style={delay(380)}>
            <a href="#enter" className="btn-primary">Begin the path</a>
            <a href="#path" className="btn-ghost">See how it works ↓</a>
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-6 flex justify-center text-xs tracking-[0.3em] text-[var(--text-faint)]" aria-hidden>
          SCROLL
        </div>
      </section>

      {/* 2. The path */}
      <section id="path" className="relative px-4 py-28">
        <div className="mx-auto grid max-w-6xl gap-14 md:grid-cols-[1fr_1.2fr]">
          <div className="md:sticky md:top-28 md:self-start">
            <p className="eyebrow reveal">The way</p>
            <h2 className="reveal mt-3 text-4xl font-bold sm:text-5xl" style={delay(100)}>
              A path, not a pile of tests.
            </h2>
            <p className="reveal mt-5 text-[var(--text-muted)]" style={delay(200)}>
              Each phase raises the standard a little. Band targets are goals for your practice, never promises: your result depends on your effort and on the real test.
            </p>
          </div>
          <ol className="relative space-y-10 pl-8">
            <span className="path-line absolute bottom-0 left-[7px] top-2 w-[2px] bg-[var(--accent)]" aria-hidden />
            {PHASES.map(([when, name, line], i) => (
              <li key={name} className="reveal relative" style={delay(i * 90)}>
                <span className="absolute -left-8 top-1.5 h-4 w-4 rounded-full border-2 border-[var(--accent)] bg-[var(--bg)]" aria-hidden />
                <p className="eyebrow">{when}</p>
                <h3 className="display mt-1 text-2xl font-bold">{name}</h3>
                <p className="mt-1 text-[var(--text-muted)]">{line}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 3. Four disciplines */}
      <section id="disciplines" className="px-4 py-28">
        <div className="mx-auto max-w-6xl">
          <p className="eyebrow reveal">Four disciplines</p>
          <h2 className="reveal mt-3 max-w-2xl text-4xl font-bold sm:text-5xl" style={delay(100)}>
            One skill at a time. All four, every week.
          </h2>
          <div className="mt-12 grid gap-5 sm:grid-cols-2">
            {DISCIPLINES.map((d, i) => (
              <article key={d.name} className="card reveal group relative overflow-hidden p-6 transition-colors hover:border-[var(--accent)]" style={delay(i * 90)}>
                <span className="kanji absolute -right-2 -top-4 text-[9rem] text-[var(--accent)] opacity-[0.08] transition-opacity group-hover:opacity-[0.16]" aria-hidden>
                  {d.kanji}
                </span>
                <h3 className="display text-2xl font-bold">{d.name}</h3>
                <p className="mt-3 max-w-sm text-[var(--text-muted)]">{d.line}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Your day */}
      <section id="day" className="relative overflow-hidden px-4 py-28">
        <div className="sun -left-40 bottom-0 h-[50vmin] w-[50vmin] opacity-[0.12]" aria-hidden />
        <div className="relative mx-auto max-w-6xl">
          <p className="eyebrow reveal">Your day</p>
          <h2 className="reveal mt-3 max-w-2xl text-4xl font-bold sm:text-5xl" style={delay(100)}>
            Two hours. A rhythm of three.
          </h2>
          <p className="reveal mt-4 max-w-xl text-[var(--text-muted)]" style={delay(180)}>
            Every day: 55 minutes on the spotlight skill, 45 minutes of speaking, 20 minutes of vocabulary. The spotlight turns every day.
          </p>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {ROTATION.map((r, i) => (
              <div key={r.day} className="card reveal p-6 text-center" style={delay(i * 110)}>
                <div className="kanji text-6xl text-[var(--accent)]" aria-hidden>{r.kanji}</div>
                <p className="eyebrow mt-4">{r.day}</p>
                <p className="display mt-1 text-2xl font-bold">{r.main}</p>
                <p className="mt-1 text-sm text-[var(--text-muted)]">+ Speaking + Vocabulary</p>
                <p className="mt-4 text-sm font-semibold text-[var(--accent-2)]">120 minutes</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Tools */}
      <section id="tools" className="px-4 py-28">
        <div className="mx-auto max-w-6xl">
          <p className="eyebrow reveal">Sharpened tools</p>
          <h2 className="reveal mt-3 max-w-2xl text-4xl font-bold sm:text-5xl" style={delay(100)}>
            Practise like it counts.
          </h2>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {TOOLS.map((t, i) => (
              <article key={t.name} className="card reveal relative overflow-hidden p-6" style={delay(i * 100)}>
                <div className="kanji text-5xl text-[var(--accent-2)]" aria-hidden>{t.kanji}</div>
                <h3 className="display mt-4 text-xl font-bold">{t.name}</h3>
                <p className="mt-2 text-sm text-[var(--text-muted)]">{t.line}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Enter */}
      <section id="enter" className="grain relative flex min-h-[80dvh] items-center overflow-hidden px-4 py-28">
        <div className="sun right-[-12vmin] top-1/2 h-[60vmin] w-[60vmin] -translate-y-1/2 opacity-[0.55]" aria-hidden />
        <div className="relative mx-auto grid w-full max-w-6xl items-center gap-10 md:grid-cols-2">
          <div>
            <p className="eyebrow reveal">Enter the dojo</p>
            <h2 className="reveal mt-3 text-4xl font-bold sm:text-6xl" style={delay(100)}>
              Begin today.
            </h2>
            <p className="reveal mt-4 max-w-md text-[var(--text-muted)]" style={delay(200)}>
              Sign in with the Google account your administrator approved. Access is by invitation only, and accounts that are not approved cannot be created.
            </p>
          </div>
          <div className="card reveal p-6" style={delay(280)}>
            <LoginButton />
            {error ? <p className="mt-4 text-sm text-[var(--danger)]">Sign-in did not complete. Please try again.</p> : null}
            <p className="mt-4 text-xs text-[var(--text-faint)]">
              Practice estimates and AI feedback are never official IELTS results. Your essays and messages are private to you.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
