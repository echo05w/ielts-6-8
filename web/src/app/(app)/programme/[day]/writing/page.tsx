import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PROGRAMME_DAYS, loadCurriculumDay } from "@/lib/programme";
import { promptForDay, taskForDay } from "@/lib/writing-prompts";
import { WritingEditor } from "./writing-editor";
import { WritingFeedbackPanel } from "./writing-feedback-panel";
import { StartOnMount } from "../start-on-mount";

export const metadata: Metadata = { title: "Writing" };

export default async function WritingPage({ params }: { params: Promise<{ day: string }> }) {
  const { day: raw } = await params;
  const day = Number(raw);
  if (!Number.isInteger(day) || day < 1 || day > PROGRAMME_DAYS) notFound();
  const curriculum = await loadCurriculumDay(day);
  if (!curriculum) notFound();

  const task = taskForDay(day);
  const prompt = promptForDay(day, task);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: draft }, { data: history }, { data: lastSubmitted }] = await Promise.all([
    supabase
      .from("writing_submissions")
      .select("body, time_spent_seconds")
      .eq("user_id", user!.id)
      .eq("day_number", day)
      .eq("task_type", task)
      .eq("status", "draft")
      .maybeSingle(),
    supabase
      .from("writing_submissions")
      .select("id, day_number, task_type, word_count, submitted_at, time_spent_seconds")
      .eq("user_id", user!.id)
      .eq("status", "submitted")
      .order("submitted_at", { ascending: false })
      .limit(10),
    // Latest submitted answer for this day's task, for the automated checks.
    supabase
      .from("writing_submissions")
      .select("body")
      .eq("user_id", user!.id)
      .eq("day_number", day)
      .eq("task_type", task)
      .eq("status", "submitted")
      .order("submitted_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  return (
    <div className="space-y-8">
      <StartOnMount day={day} activity="writing" />
      <Link href={`/programme/${day}`} className="text-sm text-[var(--text-muted)] hover:text-[var(--text)]">
        ← Day {day}
      </Link>

      <header>
        <p className="eyebrow">Writing · {task === "task1" ? "Task 1" : "Task 2"} · Day {day}</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">
          {task === "task1" ? "Describe the information" : "Write an essay"}
        </h1>
        <p className="mt-2 text-sm text-[var(--text-faint)]">
          Authored prompt for this programme (not an official IELTS question). Minimum {prompt.minWords} words.
        </p>
      </header>

      <section className="card p-5 md:p-6">
        <p className="eyebrow mb-3">Task</p>
        <p className="whitespace-pre-line leading-relaxed">{prompt.prompt}</p>
      </section>

      {lastSubmitted?.body ? (
        <WritingFeedbackPanel
          text={lastSubmitted.body}
          task={task}
          minWords={prompt.minWords}
          title="Feedback on your submitted answer"
        />
      ) : null}

      <WritingEditor
        task={task}
        day={day}
        minWords={prompt.minWords}
        initialBody={draft?.body ?? ""}
        initialSeconds={draft?.time_spent_seconds ?? 0}
      />

      <section className="card p-5 md:p-6">
        <p className="eyebrow mb-3">Submitted attempts</p>
        {history && history.length > 0 ? (
          <ul className="divide-y divide-[var(--border)] text-sm">
            {history.map((h) => (
              <li key={h.id} className="flex flex-wrap justify-between gap-2 py-2.5">
                <span>
                  Day {h.day_number} · {h.task_type === "task1" ? "Task 1" : "Task 2"} · {h.word_count} words
                </span>
                <span className="text-[var(--text-muted)]">
                  {h.submitted_at ? new Date(h.submitted_at).toLocaleDateString() : ""}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-[var(--text-muted)]">No submitted attempts yet.</p>
        )}
        <p className="mt-4 text-xs text-[var(--text-faint)]">
          Feedback here is automated text checking (length, paragraphs, common phrases), not an IELTS band
          score. Teacher or AI feedback is not available.
        </p>
      </section>
    </div>
  );
}
