import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { analyse, type Performance, type SkillStat } from "@/lib/performance";

export const metadata: Metadata = { title: "Performance" };

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const signed = (n: number) => `${n > 0 ? "+" : ""}${n.toFixed(1)}`;

export default async function PerformancePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const uid = user!.id;
  const now = new Date().getTime();
  const since = new Date(now - 120 * 86_400_000).toISOString();

  // Tables from later migrations may be missing on a fresh database: a failed query just means "no data".
  const [comp, mocks, diags, writing, mistakes] = await Promise.all([
    supabase.from("activity_completions").select("activity, completed_at, duration_seconds, score_objective").eq("user_id", uid).eq("status", "completed").gte("completed_at", since),
    supabase.from("mock_attempts").select("taken_at, reading_band, listening_band").eq("user_id", uid).gte("taken_at", since),
    supabase.from("diagnostic_attempts").select("completed_at, reading_correct, reading_total, listening_correct, listening_total").eq("user_id", uid).gte("completed_at", since),
    supabase.from("ai_feedback").select("created_at, output").eq("user_id", uid).eq("kind", "writing").gte("created_at", since),
    supabase.from("mistakes").select("kind, item_id, prompt, reps, mastered, created_at, due_at").eq("user_id", uid),
  ]);

  const perf = analyse({
    now,
    completions: comp.data ?? [],
    mocks: (mocks.data ?? []).map((m) => ({ ...m, reading_band: Number(m.reading_band), listening_band: Number(m.listening_band) })),
    diags: diags.data ?? [],
    writing: writing.data ?? [],
    mistakes: mistakes.data ?? [],
  });

  return (
    <div className="space-y-8">
      <header>
        <p className="eyebrow">Performance intelligence</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">Why your score moves, or doesn&apos;t</h1>
        <p className="mt-3 max-w-2xl text-[var(--text-muted)]">
          Built from your own sessions, mocks and AI-checked essays. Bands are estimates from practice, not official IELTS results.
        </p>
      </header>

      <Predicted perf={perf} />

      <section className="grid gap-4 md:grid-cols-4">
        {perf.skills.map((s) => (
          <SkillCard key={s.skill} stat={s} weakest={perf.weakest === s.skill} />
        ))}
      </section>

      <section className="card p-5 md:p-6">
        <h2 className="text-lg font-semibold">What is holding you back</h2>
        {perf.reasons.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--text-muted)]">Nothing stands out. Keep your daily rhythm and take a mock test every couple of weeks.</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {perf.reasons.map((r) => (
              <li key={r.title} className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-4">
                <p className="flex items-center gap-2 font-medium">
                  <span
                    aria-hidden
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ background: r.level === "high" ? "var(--danger)" : r.level === "medium" ? "var(--warning)" : "var(--success)" }}
                  />
                  {r.title}
                </p>
                <p className="mt-1 text-sm text-[var(--text-muted)]">{r.detail}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card p-5 md:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold">Last 30 days</h2>
          <p className="text-sm text-[var(--text-muted)]">
            {perf.total30.minutes} min · {perf.total30.sessions} sessions · {perf.total30.activeDays} active days
          </p>
        </div>
        <Daily daily={perf.daily} />
      </section>

      <section className="card p-5 md:p-6">
        <h2 className="text-lg font-semibold">Repeated errors</h2>
        {perf.writingTags.length === 0 && perf.hotspots.length === 0 && perf.stubborn.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--text-muted)]">No patterns yet. Submit an essay for AI feedback, and wrong reading or listening answers will appear here.</p>
        ) : (
          <div className="mt-4 grid gap-6 md:grid-cols-2">
            {perf.writingTags.length > 0 && (
              <div>
                <p className="eyebrow">In your writing</p>
                <ul className="mt-2 space-y-2">
                  {perf.writingTags.map((t) => (
                    <li key={t.tag} className="text-sm">
                      <span className="font-medium">{t.tag}</span> <span className="text-[var(--text-faint)]">× {t.count}</span>
                      <p className="text-[var(--text-muted)]">
                        &ldquo;{t.original}&rdquo; → &ldquo;{t.suggestion}&rdquo;
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {(perf.hotspots.length > 0 || perf.readingTypes.tfng + perf.readingTypes.mcq > 0) && (
              <div>
                <p className="eyebrow">In reading and listening</p>
                <ul className="mt-2 space-y-2 text-sm">
                  {perf.hotspots.map((h) => (
                    <li key={h.kind + h.title}>
                      <span className="font-medium">{h.title}</span> <span className="text-[var(--text-faint)]">({h.kind}) × {h.count} missed</span>
                    </li>
                  ))}
                  {perf.readingTypes.tfng + perf.readingTypes.mcq > 0 && (
                    <li className="text-[var(--text-muted)]">
                      Missed reading questions: {perf.readingTypes.tfng} True/False/Not given, {perf.readingTypes.mcq} multiple choice.
                    </li>
                  )}
                </ul>
              </div>
            )}
            {perf.stubborn.length > 0 && (
              <div className="md:col-span-2">
                <p className="eyebrow">Still wrong after a week</p>
                <ul className="mt-2 space-y-2 text-sm">
                  {perf.stubborn.map((s) => (
                    <li key={s.text} className="text-[var(--text-muted)]">
                      <span className="text-[var(--text-faint)]">{cap(s.kind)}, {s.days} days:</span> {s.text}
                    </li>
                  ))}
                </ul>
                <Link href="/review" className="mt-3 inline-block text-sm underline">
                  Review these now{perf.overdue ? ` (${perf.overdue} due)` : ""}
                </Link>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

function Predicted({ perf }: { perf: Performance }) {
  const p = perf.predicted;
  return (
    <section className="card p-5 md:p-6">
      <p className="eyebrow">Predicted band range</p>
      {p ? (
        <>
          <p className="mt-2 text-4xl font-semibold tracking-tight">
            {p.low.toFixed(1)}–{p.high.toFixed(1)}
          </p>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            Based on {p.basedOn.map(cap).join(", ")}.{" "}
            {p.solid ? "" : "The range is wide because there are few results so far. "}
            Speaking is not scored by the app, so it is not included.
          </p>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Momentum: {perf.momentum === null ? "not enough results in 30 days to tell yet." : `${signed(perf.momentum)} band per 30 days.`}
          </p>
        </>
      ) : (
        <p className="mt-2 text-sm text-[var(--text-muted)]">
          No scored results yet. <Link href="/diagnostic" className="underline">Take the diagnostic</Link> or <Link href="/mock" className="underline">a mock test</Link> to get your first range.
        </p>
      )}
    </section>
  );
}

function SkillCard({ stat, weakest }: { stat: SkillStat; weakest: boolean }) {
  const speaking = stat.skill === "speaking";
  return (
    <div className="card p-5" style={weakest ? { borderColor: "var(--accent)" } : undefined}>
      <p className="eyebrow">
        {cap(stat.skill)}
        {weakest ? " · weakest" : ""}
      </p>
      {speaking ? (
        <>
          <p className="mt-2 text-2xl font-semibold tracking-tight">{stat.sessions30} sessions</p>
          <p className="mt-1 text-xs text-[var(--text-faint)]">Not scored. Volume in the last 30 days.</p>
        </>
      ) : stat.band === null ? (
        <>
          <p className="mt-2 text-2xl font-semibold tracking-tight">—</p>
          <p className="mt-1 text-xs text-[var(--text-faint)]">No scored results yet</p>
        </>
      ) : (
        <>
          <p className="mt-2 text-2xl font-semibold tracking-tight">{stat.band.toFixed(1)}</p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--surface-2)]" aria-hidden>
            <div className="h-full rounded-full bg-[var(--accent)]" style={{ width: `${(stat.band / 9) * 100}%` }} />
          </div>
          <p className="mt-2 text-xs text-[var(--text-faint)]">
            {stat.slope30 === null ? "Trend: need 3+ results" : `30 days: ${signed(stat.slope30)}`} · {stat.n} result{stat.n === 1 ? "" : "s"} · {stat.sessions30} sessions
          </p>
        </>
      )}
    </div>
  );
}

function Daily({ daily }: { daily: Performance["daily"] }) {
  const W = 600;
  const H = 110;
  const max = Math.max(30, ...daily.map((d) => d.minutes));
  const bw = W / daily.length;
  return (
    <div className="mt-3">
      <svg viewBox={`0 0 ${W} ${H + 16}`} className="w-full" role="img" aria-label="Minutes studied per day over the last 30 days">
        {daily.map((d, i) => {
          const h = (d.minutes / max) * H;
          return (
            <g key={i}>
              <rect x={i * bw + 2} y={H - h} width={bw - 4} height={Math.max(h, d.count ? 3 : 1)} rx="2" fill={d.count ? "var(--accent)" : "var(--border)"}>
                <title>{`${d.label}: ${d.minutes} min`}</title>
              </rect>
              {i % 7 === 0 && (
                <text x={i * bw} y={H + 13} fontSize="10" fill="var(--text-faint)">
                  {d.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
