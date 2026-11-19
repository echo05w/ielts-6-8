import { writingFeedback } from "@/lib/writing-feedback";

type Props = {
  text: string;
  task: "task1" | "task2";
  minWords: number;
  title: string;
  /** Drop the card frame when the panel sits inside another container. */
  bare?: boolean;
};

/** Automated text checks. Always labelled as automated and never shown as a band score. */
export function WritingFeedbackPanel({ text, task, minWords, title, bare = false }: Props) {
  const fb = writingFeedback(text, task, minWords);
  const met = fb.checks.filter((c) => c.status === "met").length;
  const titleId = bare ? "writing-feedback-live" : "writing-feedback-submitted";

  return (
    <section className={bare ? "p-4" : "card p-5 md:p-6"} aria-labelledby={titleId}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id={titleId} className="eyebrow">
          {title}
        </h2>
        <span className="rounded-md border border-[var(--border)] px-2 py-0.5 text-xs text-[var(--text-muted)]">
          Automated · not an IELTS band
        </span>
      </div>

      <p className="mt-3 text-sm text-[var(--text-muted)]">
        {met} of {fb.checks.length} checks found · {fb.words} words · {fb.paragraphs} paragraph
        {fb.paragraphs === 1 ? "" : "s"} · {fb.sentences} sentence{fb.sentences === 1 ? "" : "s"}
      </p>

      <ul className="mt-4 space-y-3">
        {fb.checks.map((c) => (
          <li key={c.id} className="flex gap-3 text-sm">
            <span
              aria-hidden="true"
              className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                c.status === "met"
                  ? "bg-[var(--success)]/15 text-[var(--success)]"
                  : "bg-[var(--warning)]/15 text-[var(--warning)]"
              }`}
            >
              {c.status === "met" ? "✓" : "!"}
            </span>
            <div className="min-w-0">
              <p className="font-medium">
                {c.label}
                <span className="sr-only">{c.status === "met" ? " (found)" : " (check this)"}</span>
              </p>
              <p className="mt-0.5 break-words text-[var(--text-muted)]">{c.detail}</p>
            </div>
          </li>
        ))}
      </ul>

      <p className="mt-5 text-xs text-[var(--text-faint)]">
        These checks look only at length, layout and common phrases. They cannot judge whether your ideas
        answer the question, or how accurate your grammar is, so a full set of ticks does not mean a high
        band. Read each point and decide for yourself.
      </p>
    </section>
  );
}
