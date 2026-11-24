import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { VOCABULARY } from "@/lib/vocabulary-items";
import { ReviewSession, type ReviewCard } from "./review-session";
import { LondonCard } from "@/components/london-card";

export const metadata: Metadata = { title: "Review mistakes" };

export default async function ReviewPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const now = new Date().toISOString();
  const { data: writingRows } = await supabase
    .from("mistakes")
    .select("explanation")
    .eq("user_id", user!.id)
    .eq("kind", "writing")
    .limit(200);
  const tagCounts = new Map<string, number>();
  for (const r of writingRows ?? []) {
    const m = String(r.explanation).match(/^Error type: ([A-Za-z ]+)\./);
    if (m) tagCounts.set(m[1], (tagCounts.get(m[1]) ?? 0) + 1);
  }
  const topTags = [...tagCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);

  const [due, total, difficult] = await Promise.all([
    supabase
      .from("mistakes")
      .select("id, kind, prompt, correct, explanation")
      .eq("user_id", user!.id)
      .eq("mastered", false)
      .lte("due_at", now)
      .order("due_at")
      .limit(10),
    supabase.from("mistakes").select("id", { count: "exact", head: true }).eq("user_id", user!.id).eq("mastered", false),
    supabase.from("user_vocabulary").select("word_id").eq("user_id", user!.id).eq("status", "difficult").limit(5),
  ]);

  const missing = !!due.error;
  const cards: ReviewCard[] = [
    ...(due.data ?? []).map((m) => ({
      type: "mistake" as const,
      id: m.id as string,
      prompt: m.prompt as string,
      answer: m.correct as string,
      extra: m.explanation as string,
      label: m.kind === "listening" ? "Listening mistake" : m.kind === "writing" ? "Writing correction: rewrite it" : "Reading mistake",
    })),
    ...(difficult.data ?? []).flatMap((r) => {
      const w = VOCABULARY.find((v) => v.id === r.word_id);
      return w
        ? [{ type: "word" as const, id: w.id, prompt: `What does "${w.word}" mean, and can you use it in a sentence?`, answer: w.definition, extra: `Example: ${w.example}`, label: "Difficult word", word: w.word }]
        : [];
    }),
  ];

  return (
    <div className="space-y-8">
      <header>
        <p className="eyebrow">Spaced review</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">Review mistakes</h1>
        <p className="mt-3 max-w-2xl text-[var(--text-muted)]">
          Every wrong answer from reading and listening, and every AI correction on your essays, is saved here. Each one comes back after 1, 2, 4, 8, 16 and 32 days
          while you keep getting it right. Five minutes a day is enough.
          {total.count != null ? ` ${total.count} item${total.count === 1 ? "" : "s"} in your notebook.` : ""}
        </p>
      </header>
      <LondonCard src="/img/london-postcard.jpg" position="center 45%" height={190}>
        <p className="eyebrow !text-[#d6cfbf]">Little and often</p>
        <p className="condensed text-3xl leading-none md:text-4xl">FIVE MINUTES A DAY BEATS A PANIC BEFORE THE EXAM</p>
      </LondonCard>

      {topTags.length > 0 ? (
        <section className="card p-5 md:p-6">
          <p className="eyebrow">Your most frequent writing errors</p>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            {topTags.map(([t, c]) => `${t} (${c})`).join(" · ")}. Aim to fix the top one in your next essay: that is the quickest way to raise Grammatical Range and Accuracy.
          </p>
        </section>
      ) : null}
      {missing ? (
        <p className="card p-6 text-[var(--text-muted)]">The mistake notebook needs a database update first (migration 0016, owner step).</p>
      ) : (
        <ReviewSession cards={cards} />
      )}
    </div>
  );
}
