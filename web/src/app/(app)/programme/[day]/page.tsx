import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  BOOK_NAMES,
  KIND_LABELS,
  PROGRAMME_DAYS,
  SESSION_PLANS,
  activitiesForDay,
  dailyMinutes,
  focusForDay,
  loadCurriculumDay,
  loadDailyHours,
  sessionStepsFor,
} from "@/lib/programme";
import { DailyTimeChoice } from "@/components/daily-time-choice";
import { guardDay } from "@/lib/day-access";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Programme day" };

export default async function ProgrammeDayPage({
  params,
  searchParams,
}: {
  params: Promise<{ day: string }>;
  searchParams: Promise<{ locked?: string }>;
}) {
  const { day: raw } = await params;
  const { locked } = await searchParams;
  const day = Number(raw);
  if (!Number.isInteger(day) || day < 1 || day > PROGRAMME_DAYS) notFound();
  const progress = await guardDay(day);
  const lockedDay = Number(locked);
  const dayDone = Boolean(progress?.completed.has(day));
  const behindNow = Boolean(progress && progress.day === day && progress.behind > 0);

  const curriculum = await loadCurriculumDay(day);
  if (!curriculum) notFound();

  const refs = Object.entries(curriculum.section_refs ?? {});
  const focusLabel = focusForDay(day).charAt(0).toUpperCase() + focusForDay(day).slice(1);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: completions } = await supabase
    .from("activity_completions")
    .select("activity, status")
    .eq("user_id", user!.id)
    .eq("day_number", day);
  const chosenHours = await loadDailyHours(supabase, user!.id);
  const hours = chosenHours ?? 2;
  const statusOf = (key: string) => completions?.find((c) => c.activity === key)?.status ?? "not_started";

  // Which activities have a working workspace today.
  const WORKSPACE: Record<string, string> = {
    listening: `/programme/${day}/listening`,
    reading: `/programme/${day}/reading`,
    writing: `/programme/${day}/writing`,
    speaking: `/programme/${day}/speaking`,
    vocabulary: `/programme/${day}/vocabulary`,
  };

  return (
    <div className="space-y-8">
      <Link href="/programme" className="text-sm text-[var(--text-muted)] hover:text-[var(--text)]">
        ← Programme
      </Link>

      <header>
        <p className="eyebrow">
          Day {day} of {PROGRAMME_DAYS} · {curriculum.phase_name}
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">
          {curriculum.unit_title
            ? `Unit ${curriculum.unit_number}: ${curriculum.unit_title}`
            : KIND_LABELS[curriculum.day_kind]}
        </h1>
        <p className="mt-3 text-[var(--text-muted)]">{KIND_LABELS[curriculum.day_kind]}</p>
      </header>

      {Number.isInteger(lockedDay) && lockedDay > day ? (
        <section className="card border-[var(--accent)] p-4 text-sm" role="status">
          Day {lockedDay} is locked until Day {day} is finished. Finish this day first, then you can go further.
        </section>
      ) : null}

      {behindNow && progress ? (
        <section className="card border-[var(--accent)] p-4 text-sm" role="status">
          You are {progress.behind} day{progress.behind === 1 ? "" : "s"} behind. Finish this day first. The next missed day
          opens as soon as this one is done.
        </section>
      ) : null}

      {dayDone ? (
        <section className="card p-4 text-sm" role="status">
          Day {day} is finished.{" "}
          {progress?.day === day ? `Day ${Math.min(day + 1, PROGRAMME_DAYS)} opens tomorrow.` : "Go on to the next day when you are ready."}
        </section>
      ) : null}

      {chosenHours === null ? <DailyTimeChoice current={null} ask /> : null}

      <section className="card p-5 md:p-6">
        <h2 className="text-lg font-semibold">{dayDone ? "Done" : "Today"}: {focusLabel} + Speaking + Vocabulary ({dailyMinutes(hours)} minutes)</h2>
        <ol className="mt-4 divide-y divide-[var(--border)]">
          {activitiesForDay(day, hours).map((a) => {
            const ref = refs.find(([k]) => k === a.key)?.[1];
            const status = statusOf(a.key);
            const href = WORKSPACE[a.key];
            return (
              <li key={a.key} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <span className="font-medium">{a.label}</span>
                  <span className="ml-2 text-sm text-[var(--text-muted)]">{a.minutes} min</span>
                  <span className="ml-2 text-xs text-[var(--text-faint)]">
                    {status === "completed" ? "· Completed" : status === "in_progress" ? "· In progress" : ""}
                  </span>
                  {ref ? <p className="text-xs text-[var(--text-faint)]">{ref}</p> : null}
                </div>
                {href ? (
                  <Link href={href} className="btn-ghost text-sm whitespace-nowrap text-center">
                    {status === "completed" ? "Review" : "Open"}
                  </Link>
                ) : (
                  <span className="text-xs text-[var(--text-faint)]">
                    Workspace not built yet. Cannot be completed.
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      {activitiesForDay(day, hours).map((a) => (
        <section key={a.key} className="card p-5 md:p-6">
          <h2 className="text-lg font-semibold">
            {a.label} session · {a.minutes} min
          </h2>
          <ol className="mt-3 space-y-3 text-sm">
            {sessionStepsFor(a.key, hours).map((s, i) => (
              <li key={i} className="flex gap-3">
                <span className="w-14 shrink-0 text-[var(--text-muted)]">{s.minutes} min</span>
                <span>
                  <span className="font-medium">{s.title}.</span>{" "}
                  <span className="text-[var(--text-muted)]">{s.detail}</span>
                </span>
              </li>
            ))}
          </ol>
          <p className="eyebrow mt-4">Extra material</p>
          <ul className="mt-2 space-y-1 text-sm">
            {SESSION_PLANS[a.key].resources.map((r) => (
              <li key={r.href}>
                <a href={r.href} target="_blank" rel="noopener noreferrer" className="underline">
                  {r.label}
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <section className="card p-5 md:p-6 text-sm text-[var(--text-muted)]">
        <p className="eyebrow mb-2">Source</p>
        {curriculum.source_book ? (
          <p>
            Primary source: {BOOK_NAMES[curriculum.source_book]}. Open the page references above in your own copy of the
            book. Lesson content is written for this programme and cites the book rather than copying it.
          </p>
        ) : (
          <p>This day uses authored practice. It is labelled as supplementary, not official IELTS material.</p>
        )}
      </section>
    </div>
  );
}
