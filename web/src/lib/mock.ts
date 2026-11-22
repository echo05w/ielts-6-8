import { READING_PASSAGES, scoreReading, type ReadingPassage } from "@/lib/reading-passages";
import { listeningSetByIndex, scoreListening, type ListeningSet } from "@/lib/listening-items";
import { estimateRange, rawToBand } from "@/lib/band";

/** Mock number n (0, 1, 2 …) always gets the same three passages and three listening sets. */
export function mockContent(n: number): { passages: ReadingPassage[]; sets: ListeningSet[] } {
  const passages = [0, 1, 2].map((k) => READING_PASSAGES[(3 * n + k + 7) % READING_PASSAGES.length]);
  const sets = [0, 1, 2].map((k) => listeningSetByIndex(3 * n + k + 11));
  return { passages, sets };
}

export const MOCK_MINUTES = { reading: 60, listening: 30 };

/** Scores a whole mock. Reading answers: tfng text or option index; listening answers: option index (all as strings). */
export function scoreMock(n: number, answers: Record<string, string>) {
  const { passages, sets } = mockContent(n);
  let rc = 0;
  let rt = 0;
  const wrongReading: { passage: ReadingPassage; given: Record<string, string> }[] = [];
  for (const p of passages) {
    const given: Record<string, string> = {};
    for (const q of p.questions) given[q.id] = answers[`${p.id}:${q.id}`] ?? "";
    const r = scoreReading(p, given);
    rc += r.correct;
    rt += r.total;
    wrongReading.push({ passage: p, given });
  }
  let lc = 0;
  let lt = 0;
  const wrongListening: { set: ListeningSet; given: Record<string, string> }[] = [];
  for (const s of sets) {
    const given: Record<string, string> = {};
    for (const q of s.questions) given[q.id] = answers[`${s.id}:${q.id}`] ?? "";
    const r = scoreListening(s, given);
    lc += r.correct;
    lt += r.total;
    wrongListening.push({ set: s, given });
  }
  const readingBand = rawToBand("reading", rc, rt);
  const listeningBand = rawToBand("listening", lc, lt);
  const range = estimateRange(readingBand, listeningBand);
  return { rc, rt, lc, lt, readingBand, listeningBand, range, wrongReading, wrongListening };
}
