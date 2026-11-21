import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { activitiesForDay, PROGRAMME_DAYS } from "@/lib/programme";
import { formatBand } from "@/lib/diagnostic";
import Link from "next/link";
import { LocalTime } from "@/components/local-time";

export const metadata: Metadata = { title: "Progress" };

type Completion = {
  day_number: number;
  activity: string;
  status: string;
  completed_at: string | null;
  duration_seconds: number | null;
  score_objective: number | null;
};

const DAY_MS = 86_400_000;

function dayKey(d: Date) {
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())).getTime() / DAY_MS;
}

export default async function ProgressPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: completionRows }, { data: writing }, { data: vocab }, { data: diagnostic }] = await Promise.all([
    supabase
      .from("activity_completions")
      .select("day_number, activity, status, completed_at, duration_seconds, score_objective")
      .eq("user_id", user!.id),
    supabase.from("writing_submissions").select("word_count").eq("user_id", user!.id).eq("status", "submitted"),
    supabase.from("user_vocabulary").select("status").eq("user_id", user!.id),
    // Latest diagnostic estimate (null if none yet, or if migration 0011 is not applied).
    supabase
      .from("diagnostic_attempts")
      .select("band_low, band_high, completed_at, listening_total")
      .eq("user_id", user!.id)
      .order("completed_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  const done = ((completionRows ?? []) as Completion[]).filter((c) => c.status === "completed");

  // Days with all five activities completed.
  const byDay = new Map<number, Set<string>>();
  for (const c of done) {
    if (!byDay.has(c.day_number)) byDay.set(c.day_number, new Set());
    byDay.get(c.day_number)!.add(c.activity);
  }
  const fullDays = [...byDay.entries()].filter(([d, s]) => activitiesForDay(d).every((a) => s.has(a.key))).length;

  // Streak: consecutive calendar days with any completed activity, ending today or yesterday.
  const activeDays = new Set(done.filter((c) => c.completed_at).map((c) => dayKey(new Date(c.completed_at!))));
  let streak = 0;
  const today = dayKey(new Date());
  let cursor = activeDays.has(today) ? today : today - 1;
  while (activeDays.has(cursor)) {
    streak++;
    cursor -= 1;
  }

  // Minutes in the last seven calendar days.
  const weekStart = today - 6;
  const weekSeconds = done
    .filter((c) => c.completed_at && dayKey(new Date(c.completed_at)) >= weekStart)
    .reduce((s, c) => s + (c.duration_seconds ?? 0), 0);
  const weekMinutes = Math.round(weekSeconds / 60);

  const reading = done.filter((c) => c.activity === "reading" && c.score_objective !== null);
  const readingAvg = reading.length ? Math.round(reading.reduce((s, c) => s + Number(c.score_objective), 0) / reading.length) : null;
  const speakingCount = done.filter((c) => c.activity === "speaking").length;
  const vocabCompleted = done.filter((c) => c.activity === "vocabulary").length;
  const wordCounts = (writing ?? []).map((w) => w.word_count as number);
  const writingAvg = wordCounts.length ? Math.round(wordCounts.reduce((a, b) => a + b, 0) / wordCounts.length) : null;
  const learned = (vocab ?? []).filter((v) => v.status === "learned").length;
  const difficult = (vocab ?? []).filter((v) => v.status === "difficult").length;

  const percent = Math.round((fullDays / PROGRAMME_DAYS) * 100);

  return (
    <div className="space-y-8">
      <header>
        <p className="eyebrow">Your record</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">Progress</h1>
        <p className="mt-3 max-w-2xl text-[var(--text-muted)]">
          Everything here comes from activity you completed. Practice scores are objective exercise results, not official IELTS scores.
        </p>
      </header>

      <section className="grid gap-4 md:grid-cols-4">
        <Stat label="Full days" value={`${fullDays} / ${PROGRAMME_DAYS}`} hint={`${percent}% of the programme`} />
        <Stat label="Study streak" value={`${streak} day${streak === 1 ? "" : "s"}`} hint="Ends today or yesterday" />
        <Stat label="Last 7 days" value={`${weekMinutes} min`} hint="Recorded activity time" />
        {diagnostic ? (
          <Stat
            label="Estimated band"
            value={`${formatBand(Number(diagnostic.band_low))}–${formatBand(Number(diagnostic.band_high))}`}
            hint={
              <>
                Estimate from the <LocalTime iso={diagnostic.completed_at} mode="date" /> diagnostic
                {diagnostic.listening_total ? "" : " (reading only)"} · not an official result
              </>
            }
            href="/diagnostic"
          />
        ) : (
          <Stat label="Estimated band" value="Not measured" hint="Take the diagnostic to get an estimate" href="/diagnostic" />
        )}
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <Card title="Reading">
          <Row label="Completed sessions" value={String(done.filter((c) => c.activity === "reading").length)} />
          <Row label="Average practice score" value={readingAvg === null ? "—" : `${readingAvg}%`} />
        </Card>
        <Card title="Writing">
          <Row label="Submitted tasks" value={String(wordCounts.length)} />
          <Row label="Average length" value={writingAvg === null ? "—" : `${writingAvg} words`} />
          <p className="mt-3 text-xs text-[var(--text-faint)]">Each submitted task gets automated checks on its writing page (not an IELTS band).</p>
        </Card>
        <Card title="Speaking">
          <Row label="Completed tasks" value={String(speakingCount)} />
          <p className="mt-3 text-xs text-[var(--text-faint)]">Completion is self-reported. No pronunciation or fluency scores are shown.</p>
        </Card>
        <Card title="Vocabulary">
          <Row label="Days completed" value={String(vocabCompleted)} />
          <Row label="Words marked learned" value={String(learned)} />
          <Row label="Words marked difficult" value={String(difficult)} />
          <p className="mt-3 text-xs text-[var(--text-faint)]">Marking a word learned is your own judgement, not a test of recall.</p>
        </Card>
      </section>
    </div>
  );
}

function Stat({ label, value, hint, href }: { label: string; value: string; hint?: React.ReactNode; href?: string }) {
  const inner = (
    <>
      <p className="eyebrow">{label}</p>
      <p className="mt-2 text-2xl font-semibold tracking-tight">{value}</p>
      {hint ? <p className="mt-1 text-xs text-[var(--text-faint)]">{hint}</p> : null}
    </>
  );
  return href ? (
    <Link href={href} className="card block p-5 transition-colors hover:border-[var(--border-strong)]">
      {inner}
    </Link>
  ) : (
    <div className="card p-5">{inner}</div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="card p-5 md:p-6">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="mt-3 divide-y divide-[var(--border)]">{children}</div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-2 text-sm">
      <span className="text-[var(--text-muted)]">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}
