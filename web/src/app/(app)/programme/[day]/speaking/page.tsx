import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PROGRAMME_DAYS, loadCurriculumDay } from "@/lib/programme";
import { cueForDay, part1ForDay } from "@/lib/speaking-prompts";
import { SpeakingTimer } from "./speaking-timer";
import { guardDay } from "@/lib/day-access";
import { StartOnMount } from "../start-on-mount";
import { AiSpeakingFeedback } from "../ai-panels";
import { SpeakingRecorder } from "@/components/speaking-recorder";
import { aiConfigured } from "@/lib/ai/gemini";
import { SPEAKING_MIN_WORDS } from "@/lib/ai/feedback";

export const metadata: Metadata = { title: "Speaking" };

export default async function SpeakingPage({ params }: { params: Promise<{ day: string }> }) {
  const { day: raw } = await params;
  const day = Number(raw);
  if (!Number.isInteger(day) || day < 1 || day > PROGRAMME_DAYS) notFound();
  await guardDay(day);
  const curriculum = await loadCurriculumDay(day);
  if (!curriculum) notFound();

  const cue = cueForDay(day);
  const part1 = part1ForDay(day);

  return (
    <div className="space-y-8">
      <StartOnMount day={day} activity="speaking" />
      <Link href={`/programme/${day}`} className="text-sm text-[var(--text-muted)] hover:text-[var(--text)]">
        ← Day {day}
      </Link>

      <header>
        <p className="eyebrow">Speaking · Part 2 · Day {day}</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">Cue card</h1>
        <p className="mt-2 text-sm text-[var(--text-faint)]">
          Authored prompt for this programme (not an official IELTS question). Speaking is required every day.
        </p>
      </header>

      <section className="card p-5 md:p-6">
        <p className="eyebrow mb-3">Describe</p>
        <p className="text-lg font-medium">{cue.topic}</p>
        <p className="mt-3 text-[var(--text-muted)]">You should say:</p>
        <ul className="mt-2 list-disc space-y-1 pl-6 text-[var(--text)]">
          {cue.points.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      </section>

      <SpeakingTimer day={day} />

      <SpeakingRecorder />

      {aiConfigured() ? <AiSpeakingFeedback day={day} minWords={SPEAKING_MIN_WORDS} /> : null}

      <section className="grid gap-4 md:grid-cols-2">
        <div className="card p-5">
          <p className="eyebrow mb-3">Part 1 warm-up · {part1.topic} (authored)</p>
          <ul className="list-disc space-y-2 pl-5 text-sm text-[var(--text-muted)]">
            {part1.questions.map((q) => <li key={q}>{q}</li>)}
          </ul>
        </div>
        <div className="card p-5">
          <p className="eyebrow mb-3">Part 3 discussion on this topic (authored)</p>
          <ul className="list-disc space-y-2 pl-5 text-sm text-[var(--text-muted)]">
            {cue.part3.map((q) => <li key={q}>{q}</li>)}
          </ul>
        </div>
      </section>

      <p className="text-xs text-[var(--text-faint)]">
        The recorder above keeps your voice only in your own browser while the page is open; the app never stores
        audio. Completion here is a self-report that you finished the task aloud, and it is labelled as such.
      </p>
    </div>
  );
}
