import Link from "next/link";
import { Icon } from "@/components/icons";

/**
 * Dashboard hero: a giant "DAY n" sits behind a cut-out Big Ben, in front of a red disc; Bob peeks in at the corner.
 * Purely presentational: it only receives text and a link, so the dashboard logic is unchanged.
 */
export function DayHero({
  day,
  name,
  summary,
  href,
}: {
  day: number | null;
  name: string;
  summary: string;
  href: string | null;
}) {
  return (
    <section className="dayhero relative isolate overflow-hidden rounded-[28px] bg-black text-[#f3efe6]" aria-label={`Welcome, ${name}`}>
      <div className="dh-visual" aria-hidden>
        <div className="dh-disc" />
        <p className="dh-title condensed">{day ? `DAY ${day}` : "WELCOME"}</p>
        {/* eslint-disable-next-line @next/next/no-img-element -- decorative cut-outs */}
        <img className="dh-tower" src="/img/bigben-blue.png" alt="" />
        {/* eslint-disable-next-line @next/next/no-img-element -- decorative cut-outs */}
        <img className="dh-bob" src="/img/bob.png" alt="" />
      </div>
      <div className="dh-copy">
        <p className="eyebrow !text-[#d6cfbf]">Welcome back</p>
        <h1 className="display mt-1 text-3xl font-bold md:text-4xl">Hello, {name}</h1>
        <p className="mt-2 max-w-sm text-sm text-[#d6cfbf]">{summary}</p>
        {href ? (
          <Link href={href} className="btn-primary mt-4 inline-flex items-center gap-2">
            START LEARNING <Icon name="arrow" className="h-4 w-4" />
          </Link>
        ) : (
          <Link href="/profile" className="btn-primary mt-4 inline-flex items-center gap-2">
            Set your start date <Icon name="arrow" className="h-4 w-4" />
          </Link>
        )}
      </div>
    </section>
  );
}
