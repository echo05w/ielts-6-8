import type { ReactNode } from "react";

/** A photo card whose picture drifts slowly as you scroll (where the browser supports it), with text laid over a dark fade. */
export function LondonCard({
  src,
  alt = "",
  position = "center",
  height = 260,
  bobWord,
  children,
}: {
  src: string;
  alt?: string;
  position?: string;
  height?: number;
  /** If set, dropping Bob on this card makes him spell the word. */
  bobWord?: string;
  children?: ReactNode;
}) {
  return (
    <figure data-bob-word={bobWord} className="lc reveal relative isolate overflow-hidden rounded-[24px] border border-[var(--border-strong)] bg-black text-[#f3efe6]" style={{ minHeight: height }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- decorative photo */}
      <img className="lc-img" src={src} alt={alt} style={{ objectPosition: position }} />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/10" aria-hidden />
      {children ? <figcaption className="relative z-10 flex h-full min-h-[inherit] flex-col justify-end p-5 md:p-7">{children}</figcaption> : null}
    </figure>
  );
}
