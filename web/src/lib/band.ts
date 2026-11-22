/**
 * Raw-score to band conversion for Academic Reading and Listening (40 questions).
 * The tables below follow the commonly published approximate conversion; the official test varies slightly by
 * version, so every result here is an ESTIMATE shown as a range, never as an official IELTS result.
 * Our practice sets have fewer than 40 questions, so the percentage is scaled to 40 first.
 */

// [minimum raw score out of 40, band], highest first.
const READING: [number, number][] = [[39, 9], [37, 8.5], [35, 8], [33, 7.5], [30, 7], [27, 6.5], [23, 6], [19, 5.5], [15, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5]];
const LISTENING: [number, number][] = [[39, 9], [37, 8.5], [35, 8], [32, 7.5], [30, 7], [26, 6.5], [23, 6], [18, 5.5], [16, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5]];

export function scaledTo40(correct: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((correct / total) * 40);
}

export function rawToBand(skill: "reading" | "listening", correct: number, total: number): number {
  const raw = scaledTo40(correct, total);
  const table = skill === "reading" ? READING : LISTENING;
  return table.find(([min]) => raw >= min)?.[1] ?? 2;
}

const clamp = (n: number) => Math.min(9, Math.max(0, n));
const half = (n: number) => Math.round(n * 2) / 2;

/** Overall estimate from reading and listening only (writing and speaking are not measured by the mock). */
export function estimateRange(readingBand: number, listeningBand: number): { low: number; high: number } {
  const mid = half((readingBand + listeningBand) / 2);
  return { low: clamp(mid - 0.5), high: clamp(mid + 0.5) };
}
