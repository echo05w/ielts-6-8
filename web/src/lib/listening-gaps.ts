/**
 * Gap-fill ("note completion") questions for listening, derived from each set's own transcript.
 * Real IELTS Section 1 and 2 use form/note completion; here the key detail in a sentence (a number, price or
 * time) is blanked out. Pure functions with no imports, so they can be checked from the command line.
 *
 * The answer key is built from the transcript itself, so it can never disagree with the script.
 */

export type GapQuestion = { id: string; text: string; answers: string[] };

const UNITS: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11,
  twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
};
const TENS: Record<string, number> = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };

const WORD = "(?:zero|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|(?:twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?:[- ](?:one|two|three|four|five|six|seven|eight|nine))?)";
// Digits (with optional decimal or time colon) or a number word. Bare "one" is skipped because it is usually a pronoun.
const NUM = new RegExp(`(?:[£$€]?\\d+(?:[.:,]\\d+)?%?|\\b${WORD}\\b(?:\\s+hundred(?:\\s+and\\s+${WORD})?)?)`, "i");

/** "forty-two" -> 42, "three hundred and ten" -> 310; returns null if it is not a number phrase. */
export function wordsToNumber(input: string): number | null {
  const t = input.toLowerCase().replace(/-/g, " ").replace(/\band\b/g, " ").trim().split(/\s+/);
  if (t.length === 0 || t[0] === "") return null;
  let total = 0;
  let cur = 0;
  for (const w of t) {
    if (w in UNITS) cur += UNITS[w];
    else if (w in TENS) cur += TENS[w];
    else if (w === "hundred") cur = (cur || 1) * 100;
    else return null;
  }
  total += cur;
  return total;
}

/** Canonical form for comparing answers: lower case, no currency or spaces, number words become digits. */
export function normaliseAnswer(s: string): string {
  const raw = s.toLowerCase().trim().replace(/[£$€]/g, "").replace(/[.,;!?]+$/g, "").replace(/\s+/g, " ");
  const n = wordsToNumber(raw);
  if (n !== null) return String(n);
  return raw.replace(/(\d),(\d{3})/g, "$1$2").replace(/\s*%$/, "%").replace(/\s+/g, " ");
}

export function gapCorrect(given: string, q: GapQuestion): boolean {
  const g = normaliseAnswer(given ?? "");
  return g !== "" && q.answers.some((a) => normaliseAnswer(a) === g);
}

/** Up to `max` gaps, one per speaker turn, skipping the opening greeting. */
export function deriveGaps(setId: string, transcript: string[], max = 4): GapQuestion[] {
  const gaps: GapQuestion[] = [];
  for (let i = 1; i < transcript.length && gaps.length < max; i++) {
    const m = transcript[i].match(/^([A-Za-z][A-Za-z ]{0,24}):\s+(.*)$/);
    const body = m ? m[2] : transcript[i];
    const hit = body.match(NUM);
    if (!hit || hit.index === undefined) continue;
    const answer = hit[0];
    // skip very short sentences (little context) and years-like tokens inside words
    if (body.length < 35) continue;
    const text = body.slice(0, hit.index) + "________" + body.slice(hit.index + answer.length);
    gaps.push({ id: `${setId}-g${gaps.length + 1}`, text, answers: [answer] });
  }
  return gaps;
}
