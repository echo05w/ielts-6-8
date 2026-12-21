import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import {
  activitiesForDay,
  BOOK_NAMES,
  dailyMinutes,
  focusForDay,
  KIND_LABELS,
  PROGRAMME_DAYS,
  loadCurriculumDay,
  loadDayProgress,
  loadDailyHours,
} from "@/lib/programme";
import { diagnosticDue } from "@/lib/diagnostic";
import { DailyTimeChoice } from "@/components/daily-time-choice";
import { WelcomeTour } from "@/components/welcome-tour";
import { DayHero } from "@/components/day-hero";
import { LondonCard } from "@/components/london-card";
import { wordsForDay } from "@/lib/vocabulary-items";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: profile }, { data: programme }] = await Promise.all([
    supabase.from("user_profiles").select("display_name, target_band").eq("id", user!.id).single(),
    supabase.from("user_programmes").select("start_date").eq("user_id", user!.id).single(),
  ]);

  const progress = await loadDayProgress(supabase, user!.id, programme?.start_date ?? null);
  const day = progress.day;
  const chosenHours = await loadDailyHours(supabase, user!.id);
  const hours = chosenHours ?? 2;
  const planMinutes = dailyMinutes(hours);
  const curriculum = day ? await loadCurriculumDay(day) : null;

  // Completions recorded for today (explicit completion only).
  const { data: completions } = day
    ? await supabase
        .from("activity_completions")
        .select("activity, status, duration_seconds")
        .eq("user_id", user!.id)
        .eq("day_number", day)
    : { data: [] as { activity: string; status: string; duration_seconds: number | null }[] };

  const completedKeys = new Set(
    (completions ?? []).filter((c) => c.status === "completed").map((c) => c.activity),
  );
  const minutesSpent = (completions ?? [])
    .filter((c) => c.status === "completed")
    .reduce((sum, c) => sum + (c.duration_seconds ?? 0) / 60, 0);
  const remainingMinutes = Math.max(0, Math.round(planMinutes - minutesSpent));
  const todays = activitiesForDay(day ?? 1, hours);
  const doneToday = todays.filter((a) => completedKeys.has(a.key)).length;
  const progressPct = Math.round((doneToday / todays.length) * 100);
  const firstName = (profile?.display_name || "there").split(" ")[0];

  // Diagnostic prompt: Day 1 and checkpoint days. Hidden if the table is not set up yet (migration 0011).
  const { data: lastDiag, error: diagError } = await supabase
    .from("diagnostic_attempts")
    .select("completed_at")
    .eq("user_id", user!.id)
    .order("completed_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const showDiagnostic =
    !diagError && diagnosticDue(day, lastDiag ? new Date(lastDiag.completed_at) : null, new Date());

  return (
    <div className="space-y-8">
      <DayHero
        day={day}
        name={firstName}
        summary={
          day
            ? `Today: ${focusForDay(day)} + speaking + vocabulary, ${planMinutes} minutes. ${doneToday} of ${todays.length} done.`
            : "Set your start date to unlock today's plan."
        }
        href={day ? `/programme/${day}` : null}
      />

      {chosenHours === null ? <DailyTimeChoice current={null} ask /> : null}

      {progress.behind > 0 && day ? (
        <section className="card border-[var(--accent)] p-6">
          <p className="eyebrow">Catch up first</p>
          <h2 className="mt-2 text-lg font-semibold">
            You are {progress.behind} day{progress.behind === 1 ? "" : "s"} behind. Finish Day {day} before moving on.
          </h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Days wait until they are finished. Each missed day opens as soon as the one before it is done, so you can catch up at
            your own speed. Nothing is skipped.
          </p>
          <Link href={`/programme/${day}`} className="btn-primary mt-4 inline-block">
            Continue Day {day}
          </Link>
        </section>
      ) : null}

      {day && progress.completed.has(day) ? (
        <section className="card p-6">
          <p className="eyebrow">Day {day} finished</p>
          <h2 className="mt-2 text-lg font-semibold">Day {Math.min(day + 1, PROGRAMME_DAYS)} opens tomorrow.</h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Well done. You can review today&apos;s work any time from the day page.
          </p>
        </section>
      ) : null}

      {!programme?.start_date ? (
        <section className="card p-6">
          <h2 className="text-lg font-semibold">Set your programme start date</h2>
          <p className="mt-2 text-[var(--text-muted)]">
            Your programme day is counted from the date you start. Set it on your profile to unlock
            today&apos;s plan.
          </p>
          <Link href="/profile" className="btn-primary mt-5 inline-block">
            Go to profile
          </Link>
        </section>
      ) : null}

      {showDiagnostic ? (
        <section className="card flex flex-col gap-4 p-6 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0">
            <p className="eyebrow">Diagnostic</p>
            <h2 className="mt-2 text-lg font-semibold">
              {lastDiag ? "Time for a check-in diagnostic" : "Start with a diagnostic"}
            </h2>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              About an hour: one reading, one listening, one essay. Gives an estimated band range, not an official result.
            </p>
          </div>
          <Link href="/diagnostic" className="btn-primary shrink-0 self-start md:self-center">
            Open diagnostic
          </Link>
        </section>
      ) : null}

      <section className="grid gap-4 md:grid-cols-3">
        <Stat label="Programme day" value={day ? `${day} / ${PROGRAMME_DAYS}` : "—"} />
        <Stat label="Phase" value={curriculum?.phase_name ?? "—"} hint={curriculum ? `Phase target ${curriculum.phase_target_band}` : undefined} />
        <Stat label="Target band" value={String(profile?.target_band ?? 8)} hint="Programme goal, not a guaranteed result" />
      </section>

      {day ? (
        <section className="card relative overflow-hidden p-5 md:p-6" aria-label="Progress along the 180-day path">
          <span className="roundel pointer-events-none -right-10 -top-10 h-32 w-32 opacity-[0.16]" aria-hidden />
          <div className="relative flex items-baseline justify-between">
            <p className="eyebrow">The route</p>
            <p className="text-sm text-[var(--text-muted)]">Day {day} of {PROGRAMME_DAYS} · {Math.round((day / PROGRAMME_DAYS) * 100)}%</p>
          </div>
          <div className="belt relative mt-3" role="progressbar" aria-valuemin={0} aria-valuemax={PROGRAMME_DAYS} aria-valuenow={day}>
            <span style={{ width: `${Math.max(2, (day / PROGRAMME_DAYS) * 100)}%` }} />
          </div>
          <div className="relative mt-2 flex justify-between text-[11px] text-[var(--text-faint)]" aria-hidden>
            {["Day 1", "30", "60", "90", "120", "150", "180"].map((m) => (
              <span key={m}>{m}</span>
            ))}
          </div>
        </section>
      ) : null}

      <section className="card p-6 md:p-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0 flex-1">
            <p className="eyebrow">Today</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight">
              {curriculum?.unit_title
                ? `Unit ${curriculum.unit_number}: ${curriculum.unit_title}`
                : curriculum
                  ? KIND_LABELS[curriculum.day_kind]
                  : "Your plan starts once a start date is set"}
            </h2>
            {curriculum?.source_book ? (
              <p className="mt-2 text-sm text-[var(--text-muted)]">
                Source: {BOOK_NAMES[curriculum.source_book]} ({KIND_LABELS[curriculum.day_kind]})
              </p>
            ) : null}
          </div>
          {day ? (
            <Link href={`/programme/${day}`} className="btn-primary whitespace-nowrap text-center">
              START LEARNING
            </Link>
          ) : null}
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <div>
            <p className="eyebrow">Daily schedule ({planMinutes} min)</p>
            <ul className="mt-3 divide-y divide-[var(--border)] text-sm">
              {todays.map((a) => (
                <li key={a.key} className="flex items-center justify-between py-2.5">
                  <span className="flex items-center gap-2">
                    <span
                      aria-hidden
                      className={`inline-block h-2 w-2 rounded-full ${
                        completedKeys.has(a.key) ? "bg-[var(--success)]" : "bg-[var(--border-strong)]"
                      }`}
                    />
                    {a.label}
                    {"required" in a && a.required ? (
                      <span className="text-[10px] uppercase tracking-wider text-[var(--accent)]">required</span>
                    ) : null}
                  </span>
                  <span className="text-[var(--text-muted)]">{a.minutes} min</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-5">
            <div>
              <p className="eyebrow">Completion</p>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--surface-2)]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[var(--accent)] to-[var(--accent-2)]"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <p className="mt-2 text-sm text-[var(--text-muted)]">
                {doneToday} of {todays.length} activities completed · {remainingMinutes} min remaining
              </p>
            </div>
            <div>
              <p className="eyebrow">Speaking challenge</p>
              <p className="mt-2 text-sm text-[var(--text-muted)]">
                Speaking is in every session ({todays.find((a) => a.key === "speaking")?.minutes} min). Today&apos;s cue card and 1 + 2 minute timers open from START LEARNING.
                Completion is a self-report, because audio recording is not available yet.
              </p>
            </div>
            <div>
              <p className="eyebrow">Vocabulary of the day</p>
              <ul className="mt-2 space-y-1.5 text-sm text-[var(--text-muted)]">
                {wordsForDay(day ?? 1).map((w) => (
                  <li key={w.id} data-bob-word={w.word}>
                    <span className="font-semibold text-[var(--text)]">{w.word}</span> ({w.partOfSpeech}): {w.definition}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <LondonCard src="/img/london-night.jpg" position="center 28%" height={300} bobWord={wordsForDay(day ?? 1)[0].word}>
        <p className="eyebrow !text-[#d6cfbf]">Word of the day</p>
        {(() => {
          const w = wordsForDay(day ?? 1)[0];
          return (
            <>
              <p className="condensed mt-1 text-6xl leading-none md:text-7xl">{w.word.toUpperCase()}</p>
              <p className="mt-2 max-w-lg text-sm text-[#e6e0d2]">
                <span className="italic">{w.partOfSpeech}</span> · {w.definition}. &ldquo;{w.example}&rdquo;
              </p>
            </>
          );
        })()}
      </LondonCard>

      <WelcomeTour />

      <section className="card p-6">
        <p className="eyebrow">Estimated band</p>
        <p className="mt-2 text-lg font-semibold">Not measured yet</p>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          An estimate appears after your diagnostic assessment and objective practice results are recorded.
          Estimates are never shown as official IELTS results.
        </p>
      </section>
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="card p-5">
      <p className="eyebrow">{label}</p>
      <p className="mt-2 text-2xl font-semibold tracking-tight">{value}</p>
      {hint ? <p className="mt-1 text-xs text-[var(--text-faint)]">{hint}</p> : null}
    </div>
  );
}
