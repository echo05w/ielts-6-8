import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { KIND_LABELS, isDayUnlocked, loadDayProgress } from "@/lib/programme";
import { LondonCard } from "@/components/london-card";

export const metadata: Metadata = { title: "My Programme" };

type Row = {
  day_number: number;
  month_code: string;
  phase_name: string;
  phase_target_band: string;
  day_kind: string;
  unit_number: number | null;
  unit_title: string | null;
};

export default async function ProgrammePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: rows }, { data: programme }] = await Promise.all([
    supabase
      .from("curriculum_days")
      .select("day_number, month_code, phase_name, phase_target_band, day_kind, unit_number, unit_title")
      .order("day_number"),
    supabase.from("user_programmes").select("start_date").eq("user_id", user!.id).single(),
  ]);

  const days = (rows ?? []) as Row[];
  const progress = await loadDayProgress(supabase, user!.id, programme?.start_date ?? null);
  const current = progress.day;

  const months = new Map<string, { phase: string; target: string; days: Row[] }>();
  for (const d of days) {
    const m = months.get(d.month_code) ?? { phase: d.phase_name, target: d.phase_target_band, days: [] };
    m.days.push(d);
    months.set(d.month_code, m);
  }

  return (
    <div className="space-y-8">
      <header>
        <p className="eyebrow">180-day programme</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">My Programme</h1>
        <p className="mt-3 max-w-2xl text-[var(--text-muted)]">
          Each day is 2 hours, rotating Reading + Speaking, Listening + Speaking, Writing + Speaking, with vocabulary every day. A day waits until you finish it, so nothing is skipped. If you miss days you finish them first, in order, then carry on. After finishing today you can add an optional 1 or 2 hours of extra practice.
          Band targets are development goals, not guaranteed results.
        </p>
      </header>

      <LondonCard src="/img/london-poster.jpg" position="center 30%" height={220}>
        <p className="eyebrow !text-[#d6cfbf]">The route</p>
        <p className="condensed text-4xl leading-none md:text-5xl">{current ? `YOU ARE ON DAY ${current}` : "180 DAYS. ONE ROUTE."}</p>
      </LondonCard>

      {days.length === 0 ? (
        <section className="card p-6 text-[var(--text-muted)]">
          The curriculum has not been loaded yet. Apply the migrations in <code>supabase/migrations</code>.
        </section>
      ) : null}

      {[...months.entries()].map(([code, m]) => (
        <section key={code} className="card p-5 md:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold">
              {code} · {m.phase}
            </h2>
            <span className="text-sm text-[var(--text-muted)]">Phase target {m.target}</span>
          </div>
          <ol className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {m.days.map((d) => {
              const isCurrent = current === d.day_number;
              return (
                <li key={d.day_number}>
                  <Link
                    href={`/programme/${d.day_number}`}
                    aria-current={isCurrent ? "step" : undefined}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-sm transition-colors ${
                      isCurrent
                        ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                        : "border-[var(--border)] hover:bg-[var(--surface)]"
                    }`}
                  >
                    <span>
                      <span className="font-medium">Day {d.day_number}</span>
                      <span className="block text-xs text-[var(--text-muted)]">
                        {d.unit_title ? `Unit ${d.unit_number}: ${d.unit_title}` : KIND_LABELS[d.day_kind]}
                      </span>
                    </span>
                    {isCurrent ? (
                      <span className="text-xs text-[var(--accent)]">{progress.behind > 0 ? "Finish first" : "Today"}</span>
                    ) : progress.completed.has(d.day_number) ? (
                      <span className="text-xs text-[var(--success)]">Done</span>
                    ) : !isDayUnlocked(progress, d.day_number) ? (
                      <span className="text-xs text-[var(--text-faint)]">Locked</span>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
