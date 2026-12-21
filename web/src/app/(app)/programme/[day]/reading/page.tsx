import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PROGRAMME_DAYS, loadCurriculumDay } from "@/lib/programme";
import { passageById, passageForDay } from "@/lib/reading-passages";
import { buildReadingCoach } from "@/lib/reading-evidence";
import { ReadingForm, type PublicPassage, type PublicQuestion } from "./reading-form";
import { guardDay } from "@/lib/day-access";
import { StartOnMount } from "../start-on-mount";

export const metadata: Metadata = { title: "Reading" };

export default async function ReadingPage({ params }: { params: Promise<{ day: string }> }) {
  const { day: raw } = await params;
  const day = Number(raw);
  if (!Number.isInteger(day) || day < 1 || day > PROGRAMME_DAYS) notFound();
  await guardDay(day);
  const curriculum = await loadCurriculumDay(day);
  if (!curriculum) notFound();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: completion } = await supabase
    .from("activity_completions")
    .select("status, score_objective, details, duration_seconds")
    .eq("user_id", user!.id)
    .eq("day_number", day)
    .eq("activity", "reading")
    .maybeSingle();

  const done = completion?.status === "completed";
  const result = done
    ? (completion!.details as { passage_id?: string; correct: number; total: number; answers: { id: string; given: string; isCorrect: boolean }[] })
    : null;
  // A finished day keeps the passage it was answered on, even if the rotation has grown since.
  const passage = (result?.passage_id && passageById(result.passage_id)) || passageForDay(day);
  // Until the day is submitted the browser only gets the questions: no answers and no explanations
  // (anything passed to a client component is visible in the page data).
  const publicPassage: PublicPassage = {
    id: passage.id,
    title: passage.title,
    paragraphs: passage.paragraphs,
    questions: passage.questions.map((q): PublicQuestion => {
      if (!done) return q.type === "tfng" ? { id: q.id, type: "tfng", text: q.text } : { id: q.id, type: "mcq", text: q.text, options: q.options };
      return q;
    }),
  };
  // Evidence sentences and tips are only built once the day is submitted.
  const coach = result ? buildReadingCoach(passage, result.answers, completion?.duration_seconds) : null;

  return (
    <div className="space-y-8">
      <StartOnMount day={day} activity="reading" />
      <Link href={`/programme/${day}`} className="text-sm text-[var(--text-muted)] hover:text-[var(--text)]">
        ← Day {day}
      </Link>

      <header>
        <p className="eyebrow">Reading · Day {day}</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">{passage.title}</h1>
        <p className="mt-2 text-sm text-[var(--text-faint)]">
          Authored passage for this programme (not an official IELTS text). Answer all questions, then submit.
        </p>
      </header>

      <ReadingForm
        day={day}
        passage={publicPassage}
        done={done}
        result={result}
        coach={coach}
        scorePercent={completion?.score_objective ?? null}
      />
    </div>
  );
}
