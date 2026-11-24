import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { LoginButton } from "./login-button";
import { ScrollReveal } from "@/components/scroll-reveal";
import { Icon, type IconName } from "@/components/icons";

export const metadata: Metadata = { title: "Sign in" };

const SKILLS: { icon: IconName; no: string; name: string; line: string }[] = [
  { icon: "book", no: "01", name: "Reading", line: "30 authored passages. Skim, answer under time, then hunt the paraphrase behind every miss." },
  { icon: "headphones", no: "02", name: "Listening", line: "34 recordings, a different voice per speaker, one play, 30 seconds of reading time, then gap-fill. Mind the gap." },
  { icon: "pen", no: "03", name: "Writing", line: "Task 1 and Task 2 with automated checks and AI feedback. Every correction comes back as a rewrite drill." },
  { icon: "mic", no: "04", name: "Speaking", line: "Parts 1, 2 and 3 every single day. Send voice notes to the Telegram bot for an examiner-style report." },
];

const TIMETABLE: { day: string; main: string; icon: IconName }[] = [
  { day: "Day one", main: "Reading", icon: "book" },
  { day: "Day two", main: "Listening", icon: "headphones" },
  { day: "Day three", main: "Writing", icon: "pen" },
];

const KIT: { icon: IconName; name: string; line: string }[] = [
  { icon: "notebook", name: "Mistake notebook", line: "Every wrong answer and essay correction returns after 1, 2, 4, 8, 16 and 32 days." },
  { icon: "clipboard", name: "Mock tests", line: "Reading and listening in one sitting with an estimated band range. Never an official result." },
  { icon: "send", name: "Telegram bot", line: "Quizzes, essays, voice notes, reminders and a weekly report in your pocket." },
];

const STATIONS = [
  ["Months 1–2", "Foundation", "Learn the question types and build the daily habit."],
  ["Months 3–4", "Build", "Longer passages, faster listening, full essays under time."],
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
          <a href="#top" className="flex items-center gap-2.5">
            <span aria-hidden className="h-6 w-6 rounded-full" style={{ background: "radial-gradient(circle, #1c3d8f 0 26%, #f3efe6 26% 46%, #c8102e 46% 100%)" }} />
            <span className="display text-lg font-bold tracking-tight">
              IELTS <span className="text-[var(--accent)]">6 → 8</span>
            </span>
          </a>
          <nav className="hidden gap-6 text-sm text-[var(--text-muted)] md:flex" aria-label="Sections">
            <a href="#route" className="hover:text-[var(--text)]">The route</a>
            <a href="#skills" className="hover:text-[var(--text)]">Four skills</a>
            <a href="#timetable" className="hover:text-[var(--text)]">Timetable</a>
            <a href="#kit" className="hover:text-[var(--text)]">Kit</a>
          </nav>
          <a href="#enter" className="btn-primary !px-5 !py-2 text-sm">Sign in</a>
        </div>
        <div className="scroll-progress h-[2px] bg-[var(--accent)]" aria-hidden />
      </header>

      {/* 1. Hero */}
      <section id="top" className="grain relative flex min-h-dvh items-center overflow-hidden px-5 pt-20">
        <div className="roundel parallax-slow -right-[14vmin] top-[11%] h-[34vmin] w-[34vmin] opacity-90 sm:-right-[22vmin] sm:h-[64vmin] sm:w-[64vmin] sm:max-h-[620px] sm:max-w-[620px]" aria-hidden />
        <div className="parallax-fade relative mx-auto w-full max-w-6xl">
          <p className="eyebrow reveal max-w-[14rem] sm:max-w-none">Private membership · six months · 180 days</p>
          <h1 className="reveal mt-4 text-[2.6rem] font-bold leading-[1.04] sm:text-7xl md:text-8xl" style={delay(120)}>
            From <span className="stroke">band 6</span>
            <br />
            to <span className="text-[var(--accent)]">band 8</span>. Properly.
          </h1>
          <p className="reveal mt-6 max-w-xl text-lg text-[var(--text-muted)]" style={delay(260)}>
            Two focused hours a day. One skill in the spotlight, speaking every day, vocabulary to finish. Steady, structured and no nonsense.
          </p>
          <div className="reveal mt-8 flex flex-wrap items-center gap-3" style={delay(380)}>
            <a href="#enter" className="btn-primary inline-flex items-center gap-2">
              Start your journey <Icon name="arrow" className="h-4 w-4" />
            </a>
            <a href="#route" className="btn-ghost inline-flex items-center">See the route ↓</a>
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-6 flex justify-center text-[11px] tracking-[0.3em] text-[var(--text-faint)]" aria-hidden>
          SCROLL
        </div>
      </section>

      {/* 2. The route (tube-map style) */}
      <section id="route" className="relative px-5 py-24 md:py-28">
        <div className="mx-auto grid max-w-6xl gap-12 md:grid-cols-[1fr_1.2fr]">
          <div className="md:sticky md:top-28 md:self-start">
            <p className="eyebrow reveal">The route</p>
            <h2 className="reveal mt-3 text-4xl font-bold sm:text-5xl" style={delay(100)}>
              A route, not a pile of tests.
            </h2>
            <p className="reveal mt-5 text-[var(--text-muted)]" style={delay(200)}>
              Mind the gap between where you are and where you want to be. Each stop raises the standard a little. Band targets are goals for your practice, never promises: your result depends on your effort and on the real test.
            </p>
          </div>
          <ol className="relative space-y-9 pl-12">
            <span className="tube-line path-line" aria-hidden />
            {STATIONS.map(([when, name, line], i) => (
              <li key={name} className="reveal relative" style={delay(i * 90)}>
                <span className="tube-stop" style={{ top: 2 }} aria-hidden />
                <p className="eyebrow">{when}</p>
                <h3 className="display mt-1 text-2xl font-bold">{name}</h3>
                <p className="mt-1 text-[var(--text-muted)]">{line}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 3. Four skills */}
      <section id="skills" className="px-5 py-24 md:py-28">
        <div className="mx-auto max-w-6xl">
          <p className="eyebrow reveal">Four skills</p>
          <h2 className="reveal mt-3 max-w-2xl text-4xl font-bold sm:text-5xl" style={delay(100)}>
            One at a time. All four, every week.
          </h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {SKILLS.map((s, i) => (
              <article key={s.name} className="card reveal group relative overflow-hidden p-6 transition-colors hover:border-[var(--accent)]" style={delay(i * 90)}>
                <span className="display absolute -right-1 -top-3 text-8xl font-bold text-[var(--accent)] opacity-[0.1] transition-opacity group-hover:opacity-[0.2]" aria-hidden>
                  {s.no}
                </span>
                <span className="grid h-11 w-11 place-items-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
                  <Icon name={s.icon} />
                </span>
                <h3 className="display mt-4 text-2xl font-bold">{s.name}</h3>
                <p className="mt-2 max-w-sm text-[var(--text-muted)]">{s.line}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Timetable */}
      <section id="timetable" className="relative overflow-hidden px-5 py-24 md:py-28">
        <div className="roundel -left-[20vmin] bottom-0 h-[44vmin] w-[44vmin] opacity-[0.14]" aria-hidden />
        <div className="relative mx-auto max-w-6xl">
          <p className="eyebrow reveal">Your timetable</p>
          <h2 className="reveal mt-3 max-w-2xl text-4xl font-bold sm:text-5xl" style={delay(100)}>
            Two hours. A rhythm of three.
          </h2>
          <p className="reveal mt-4 max-w-xl text-[var(--text-muted)]" style={delay(180)}>
            Every day: 55 minutes on the spotlight skill, 45 minutes of speaking, 20 minutes of vocabulary. The spotlight turns daily.
          </p>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {TIMETABLE.map((r, i) => (
              <div key={r.day} className="card reveal flex items-center gap-4 p-5 md:block md:p-6 md:text-center" style={delay(i * 110)}>
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)] md:mx-auto md:h-14 md:w-14">
                  <Icon name={r.icon} className="h-6 w-6 md:h-7 md:w-7" />
                </span>
                <div className="md:mt-4">
                  <p className="eyebrow">{r.day}</p>
                  <p className="display text-2xl font-bold">{r.main}</p>
                  <p className="text-sm text-[var(--text-muted)]">+ Speaking + Vocabulary</p>
                  <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-2)] md:mt-3">
                    <Icon name="clock" className="h-4 w-4" /> 120 minutes
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Kit */}
      <section id="kit" className="px-5 py-24 md:py-28">
        <div className="mx-auto max-w-6xl">
          <p className="eyebrow reveal">Proper kit</p>
          <h2 className="reveal mt-3 max-w-2xl text-4xl font-bold sm:text-5xl" style={delay(100)}>
            Practise like it counts.
          </h2>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {KIT.map((t, i) => (
              <article key={t.name} className="card reveal p-6" style={delay(i * 100)}>
                <span className="grid h-11 w-11 place-items-center rounded-full bg-[var(--accent-soft)] text-[var(--accent-2)]">
                  <Icon name={t.icon} />
                </span>
                <h3 className="display mt-4 text-xl font-bold">{t.name}</h3>
                <p className="mt-2 text-sm text-[var(--text-muted)]">{t.line}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Sign in */}
      <section id="enter" className="grain relative flex min-h-[80dvh] items-center overflow-hidden px-5 py-24">
        <div className="roundel right-[-14vmin] top-1/2 h-[56vmin] w-[56vmin] -translate-y-1/2 opacity-[0.5]" aria-hidden />
        <div className="relative mx-auto grid w-full max-w-6xl items-center gap-10 md:grid-cols-2">
          <div>
            <p className="eyebrow reveal">Take your seat</p>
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
