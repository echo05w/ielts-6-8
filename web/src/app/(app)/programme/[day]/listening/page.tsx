import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PROGRAMME_DAYS, loadCurriculumDay } from "@/lib/programme";
import { listeningSetForDay } from "@/lib/listening-items";
import { deriveGaps } from "@/lib/listening-gaps";
import { buildListeningCoach } from "@/lib/listening-evidence";
import { ListeningForm } from "./listening-form";
import { RecordingPlayer, VoicePlayer } from "./voice-player";
import { guardDay } from "@/lib/day-access";
import { StartOnMount } from "../start-on-mount";

export const metadata: Metadata = { title: "Listening" };

export default async function ListeningPage({ params }: { params: Promise<{ day: string }> }) {
  const { day: raw } = await params;
  const day = Number(raw);
  if (!Number.isInteger(day) || day < 1 || day > PROGRAMME_DAYS) notFound();
  await guardDay(day);
  const curriculum = await loadCurriculumDay(day);
  if (!curriculum) notFound();

  const set = listeningSetForDay(day);
  const gaps = deriveGaps(set.id, set.transcript);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: completion } = await supabase
    .from("activity_completions")
    .select("status, score_objective, details, duration_seconds")
    .eq("user_id", user!.id)
    .eq("day_number", day)
    .eq("activity", "listening")
    .maybeSingle();

  const done = completion?.status === "completed";
  const result = done
    ? (completion!.details as { correct: number; total: number; answers: { id: string; given: string; isCorrect: boolean }[] })
    : null;
  const coach = result ? buildListeningCoach(set, gaps, result.answers, completion?.duration_seconds) : null;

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
          Real exam: you hear it once. Here the recording plays once until you submit (after a 30-second preview of the questions); after that you can replay it line by line. The transcript appears after you submit. Scripts are original practice material, not official IELTS audio.
        </p>
      </header>

      {/* Before submitting, the browser gets the recording file only (the script contains every answer). */}
      {done ? (
        <VoicePlayer lines={set.transcript} mp3={`/audio/${set.audioFile}`} strictOnce={false} />
      ) : (
        <RecordingPlayer mp3={`/audio/${set.audioFile}`} />
      )}

      <ListeningForm
        day={day}
        set={{ questions: set.questions.map((q) => ({ id: q.id, text: q.text, options: q.options })) }}
        transcript={done ? set.transcript : null}
        canSubmit
        done={done}
        result={result}
        coach={coach}
        scorePercent={completion?.score_objective ?? null}
        correctAnswers={done ? Object.fromEntries(set.questions.map((q) => [q.id, q.answer])) : null}
        explanations={done ? Object.fromEntries(set.questions.map((q) => [q.id, q.explanation])) : null}
        gaps={gaps.map((g) => ({ id: g.id, text: g.text }))}
        gapAnswers={done ? Object.fromEntries(gaps.map((g) => [g.id, g.answers[0]])) : null}
      />
    </div>
  );
}
