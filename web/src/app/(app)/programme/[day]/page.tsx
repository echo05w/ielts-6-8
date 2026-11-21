import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  BOOK_NAMES,
  KIND_LABELS,
  PROGRAMME_DAYS,
  SESSION_PLANS,
  activitiesForDay,
  focusForDay,
  loadCurriculumDay,
} from "@/lib/programme";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Programme day" };

export default async function ProgrammeDayPage({
  params,
}: {
  params: Promise<{ day: string }>;
}) {
  const { day: raw } = await params;
  const day = Number(raw);
  if (!Number.isInteger(day) || day < 1 || day > PROGRAMME_DAYS) notFound();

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

      <section className="card p-5 md:p-6">
        <h2 className="text-lg font-semibold">Today: {focusLabel} + Speaking + Vocabulary (120 minutes)</h2>
        <ol className="mt-4 divide-y divide-[var(--border)]">
          {activitiesForDay(day).map((a) => {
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

      {activitiesForDay(day).map((a) => (
        <section key={a.key} className="card p-5 md:p-6">
          <h2 className="text-lg font-semibold">
            {a.label} session · {a.minutes} min
          </h2>
          <ol className="mt-3 space-y-3 text-sm">
            {SESSION_PLANS[a.key].steps.map((s, i) => (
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
