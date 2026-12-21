import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PROGRAMME_DAYS, loadCurriculumDay } from "@/lib/programme";
import { wordsForDay } from "@/lib/vocabulary-items";
import { VocabularyList } from "./vocabulary-list";
import { guardDay } from "@/lib/day-access";
import { StartOnMount } from "../start-on-mount";
import { AiVocabularyHelper } from "../ai-panels";
import { aiConfigured } from "@/lib/ai/gemini";
import { validateVocabulary } from "@/lib/ai/feedback";

export const metadata: Metadata = { title: "Vocabulary" };

export default async function VocabularyPage({ params }: { params: Promise<{ day: string }> }) {
  const { day: raw } = await params;
  const day = Number(raw);
  if (!Number.isInteger(day) || day < 1 || day > PROGRAMME_DAYS) notFound();
  await guardDay(day);
  const curriculum = await loadCurriculumDay(day);
  if (!curriculum) notFound();

  const words = wordsForDay(day);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: statuses }, { data: completion }] = await Promise.all([
    supabase.from("user_vocabulary").select("word_id, status").eq("user_id", user!.id).in("word_id", words.map((w) => w.id)),
    supabase.from("activity_completions").select("status").eq("user_id", user!.id).eq("day_number", day).eq("activity", "vocabulary").maybeSingle(),
  ]);

  const aiOn = aiConfigured();
  let savedAi = null;
  if (aiOn) {
    const { data } = await supabase
      .from("ai_feedback")
      .select("output")
      .eq("user_id", user!.id)
      .eq("kind", "vocabulary")
      .eq("ref_id", `day-${day}`)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    savedAi = data ? validateVocabulary(data.output, words) : null;
  }

  const statusById: Record<string, "new" | "learned" | "difficult"> = {};
  for (const s of statuses ?? []) statusById[s.word_id] = s.status as "new" | "learned" | "difficult";

  return (
    <div className="space-y-8">
      <StartOnMount day={day} activity="vocabulary" />
      <Link href={`/programme/${day}`} className="text-sm text-[var(--text-muted)] hover:text-[var(--text)]">
        ← Day {day}
      </Link>

      <header>
        <p className="eyebrow">Vocabulary · Day {day}</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">Five words for today</h1>
        <p className="mt-2 text-sm text-[var(--text-faint)]">
          Authored word list for this programme. Mark each word learned or difficult. Seeing a word is not the same as knowing it.
        </p>
      </header>

      <VocabularyList
        day={day}
        words={words}
        initialStatus={statusById}
        completed={completion?.status === "completed"}
      />

      {aiOn ? <AiVocabularyHelper day={day} initial={savedAi} /> : null}
    </div>
  );
}
