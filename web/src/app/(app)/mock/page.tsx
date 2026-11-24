import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { MOCK_MINUTES, mockContent } from "@/lib/mock";
import { MockForm } from "./mock-form";
import { LondonCard } from "@/components/london-card";

export const metadata: Metadata = { title: "Mock test" };

export default async function MockPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: attempts, error } = await supabase
    .from("mock_attempts")
    .select("attempt_index, taken_at, reading_correct, reading_total, listening_correct, listening_total, band_low, band_high")
    .eq("user_id", user!.id)
    .order("taken_at", { ascending: false })
    .limit(8);

  if (error) {
    return (
      <div className="space-y-4">
        <h1 className="text-3xl font-semibold tracking-tight">Mock test</h1>
        <p className="card p-6 text-[var(--text-muted)]">The mock test needs a database update first (migration 0017, owner step).</p>
      </div>
    );
  }

  const { count } = await supabase.from("mock_attempts").select("id", { count: "exact", head: true }).eq("user_id", user!.id);
  const n = count ?? 0;
  const { passages, sets } = mockContent(n);

  return (
    <div className="space-y-8">
      <header>
        <p className="eyebrow">Exam practice</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">Mock test #{n + 1}</h1>
        <p className="mt-3 max-w-2xl text-[var(--text-muted)]">
          Three reading passages ({MOCK_MINUTES.reading} minutes) and three listening recordings ({MOCK_MINUTES.listening} minutes), done in one sitting like the real
          test. Each recording plays once. The result is an <strong>estimated</strong> band range from reading and listening only (writing and speaking are not
          measured here). It is not an official IELTS result. Do one every 12 days or so, with no dictionary and no pausing.
        </p>
      </header>

      <LondonCard src="/img/london-night.jpg" position="center 20%" height={190}>
        <p className="eyebrow !text-[#d6cfbf]">Exam conditions</p>
        <p className="condensed text-3xl leading-none md:text-4xl">NO PAUSING. NO DICTIONARY. JUST YOU AND THE CLOCK.</p>
      </LondonCard>

      <MockForm
        n={n}
        passages={passages.map((p) => ({
          id: p.id,
          title: p.title,
          paragraphs: p.paragraphs,
          questions: p.questions.map((q) => (q.type === "tfng" ? { id: q.id, type: "tfng" as const, text: q.text } : { id: q.id, type: "mcq" as const, text: q.text, options: q.options })),
        }))}
        sets={sets.map((s) => ({
          id: s.id,
          title: s.title,
          lines: s.transcript,
          mp3: `/audio/${s.audioFile}`,
          questions: s.questions.map((q) => ({ id: q.id, text: q.text, options: q.options })),
        }))}
      />

      {(attempts ?? []).length > 0 ? (
        <section className="card p-5 md:p-6">
          <h2 className="text-lg font-semibold">Your mock results</h2>
          <ul className="mt-3 divide-y divide-[var(--border)] text-sm">
            {(attempts ?? []).map((a) => (
              <li key={a.taken_at as string} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <span>
                  Mock #{(a.attempt_index as number) + 1} · reading {a.reading_correct}/{a.reading_total} · listening {a.listening_correct}/{a.listening_total}
                </span>
                <span className="font-medium">
                  Estimated {String(a.band_low)}–{String(a.band_high)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
