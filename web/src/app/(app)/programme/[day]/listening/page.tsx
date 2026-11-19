import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PROGRAMME_DAYS, loadCurriculumDay } from "@/lib/programme";
import { listeningSetForDay } from "@/lib/listening-items";
import { audioAvailable } from "@/lib/listening-audio";
import { ListeningForm } from "./listening-form";
import { StartOnMount } from "../start-on-mount";

export const metadata: Metadata = { title: "Listening" };

export default async function ListeningPage({ params }: { params: Promise<{ day: string }> }) {
  const { day: raw } = await params;
  const day = Number(raw);
  if (!Number.isInteger(day) || day < 1 || day > PROGRAMME_DAYS) notFound();
  const curriculum = await loadCurriculumDay(day);
  if (!curriculum) notFound();

  const set = listeningSetForDay(day);
  const hasAudio = audioAvailable(set.audioFile);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: completion } = await supabase
    .from("activity_completions")
    .select("status, score_objective, details")
    .eq("user_id", user!.id)
    .eq("day_number", day)
    .eq("activity", "listening")
    .maybeSingle();

  const done = completion?.status === "completed";
  const result = done
    ? (completion!.details as { correct: number; total: number; answers: { id: string; given: string; isCorrect: boolean }[] })
    : null;

  return (
    <div className="space-y-8">
      <StartOnMount day={day} activity="listening" />
      <Link href={`/programme/${day}`} className="text-sm text-[var(--text-muted)] hover:text-[var(--text)]">
        ← Day {day}
      </Link>

      <header>
        <p className="eyebrow">Listening · Day {day}</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">{set.title}</h1>
        <p className="mt-2 text-sm text-[var(--text-faint)]">
          Listen once or twice, then answer. The transcript appears after you submit. Scripts are original practice material, not official IELTS audio.
        </p>
      </header>

      {hasAudio ? (
        <section className="card p-5 md:p-6">
          <audio controls preload="none" src={`/audio/${set.audioFile}`} className="w-full" />
        </section>
      ) : (
        <section className="card p-5 md:p-6 text-sm">
          <p className="font-medium text-[var(--danger)]">The recording for this set has not been added yet.</p>
          <p className="mt-2 text-[var(--text-muted)]">
            Questions can be answered only once the audio file is in place at <code>public/audio/{set.audioFile}</code>.
          </p>
        </section>
      )}

      <ListeningForm
        day={day}
        set={{ questions: set.questions.map((q) => ({ id: q.id, text: q.text, options: q.options })) }}
        transcript={done ? set.transcript : null}
        canSubmit={hasAudio}
        done={done}
        result={result}
        scorePercent={completion?.score_objective ?? null}
        correctAnswers={done ? Object.fromEntries(set.questions.map((q) => [q.id, q.answer])) : null}
        explanations={done ? Object.fromEntries(set.questions.map((q) => [q.id, q.explanation])) : null}
      />
    </div>
  );
}
