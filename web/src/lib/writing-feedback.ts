/**
 * Automated writing feedback: simple, explainable text checks.
 *
 * This is NOT an IELTS band score and must never be presented as one. It looks only at
 * surface features (length, paragraphs, sentence length, common phrases). It cannot judge
 * whether ideas are relevant, accurate or well argued, so every check is phrased as
 * "found / not found" and the learner is asked to confirm it themselves.
 * No AI or external service is called.
 */
import { countWords } from "@/lib/writing-prompts";

export type CheckStatus = "met" | "check";

export type FeedbackCheck = {
  id: string;
  label: string;
  status: CheckStatus;
  detail: string;
};

export type WritingFeedback = {
  words: number;
  minWords: number;
  paragraphs: number;
  sentences: number;
  avgSentenceWords: number;
  checks: FeedbackCheck[];
};

type Task = "task1" | "task2";

/** Paragraphs are blocks separated by a blank line; single line breaks also count if no blank lines are used. */
export function countParagraphs(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  const blocks = trimmed.split(/\n\s*\n/).filter((b) => b.trim());
  if (blocks.length > 1) return blocks.length;
  return trimmed.split(/\n/).filter((l) => l.trim()).length;
}

export function splitSentences(text: string): string[] {
  return text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"'“(])/)
    .map((s) => s.trim())
    .filter((s) => countWords(s) > 0);
}

function hasAny(text: string, phrases: string[]): string | null {
  const lower = ` ${text.toLowerCase().replace(/\s+/g, " ")} `;
  for (const p of phrases) {
    const re = new RegExp(`(^|[^a-z])${p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z]|$)`);
    if (re.test(lower)) return p;
  }
  return null;
}

function countAny(text: string, phrases: string[]): string[] {
  return phrases.filter((p) => hasAny(text, [p]));
}

const STOPWORDS = new Set(
  "the a an and or but of to in on at for with by from as is are was were be been being this that these those it its it's they them their there here which who whom what when where why how than then so such not no can could will would should may might must do does did have has had i we you he she our your his her my me us also more most very much many some any all each other into over under between about while whereas however because".split(
    " ",
  ),
);

/** Content words used five or more times (a prompt to vary vocabulary, not an error). */
export function repeatedWords(text: string, min = 5): { word: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const raw of text.toLowerCase().match(/[a-z][a-z'-]+/g) ?? []) {
    const w = raw.replace(/'s$/, "");
    if (w.length < 4 || STOPWORDS.has(w)) continue;
    counts.set(w, (counts.get(w) ?? 0) + 1);
  }
  return [...counts.entries()]
    .filter(([, c]) => c >= min)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([word, count]) => ({ word, count }));
}

const LINKERS = [
  "however",
  "moreover",
  "furthermore",
  "in addition",
  "therefore",
  "as a result",
  "consequently",
  "on the other hand",
  "in contrast",
  "for example",
  "for instance",
  "although",
  "whereas",
  "nevertheless",
  "firstly",
  "secondly",
  "finally",
];

const CONTRACTION = /\b(\w+n't|it's|that's|there's|i'm|i've|i'd|i'll|we're|they're|you're|let's|won't|can't)\b/gi;

export function writingFeedback(text: string, task: Task, minWords: number): WritingFeedback {
  const words = countWords(text);
  const paragraphs = countParagraphs(text);
  const sentences = splitSentences(text);
  const avgSentenceWords = sentences.length ? Math.round(words / sentences.length) : 0;
  const longest = sentences.reduce((m, s) => Math.max(m, countWords(s)), 0);
  const checks: FeedbackCheck[] = [];

  checks.push({
    id: "length",
    label: `At least ${minWords} words`,
    status: words >= minWords ? "met" : "check",
    detail:
      words >= minWords
        ? `${words} words.`
        : `${words} words: ${minWords - words} short of the minimum. Answers under the minimum lose marks in the exam.`,
  });

  const [pMin, pMax] = task === "task1" ? [3, 4] : [4, 5];
  checks.push({
    id: "paragraphs",
    label: `${pMin}–${pMax} paragraphs`,
    status: paragraphs >= pMin && paragraphs <= pMax + 1 ? "met" : "check",
    detail:
      paragraphs < pMin
        ? `${paragraphs} found. A common plan is ${
            task === "task1" ? "introduction, overview, then one or two detail paragraphs" : "introduction, two or three body paragraphs, conclusion"
          }. Leave a blank line between paragraphs.`
        : `${paragraphs} found.`,
  });

  checks.push({
    id: "sentences",
    label: "Sentences of a readable length",
    status: sentences.length > 0 && avgSentenceWords <= 28 && longest <= 45 ? "met" : "check",
    detail: sentences.length
      ? `${sentences.length} sentences, about ${avgSentenceWords} words each; longest ${longest}.${
          longest > 45 ? " Consider splitting the longest sentence." : ""
        }`
      : "No complete sentences found yet.",
  });

  if (task === "task1") {
    const overview = hasAny(text, ["overall", "in general", "it is clear", "it is evident", "the most noticeable", "the main trend"]);
    checks.push({
      id: "overview",
      label: "Clear overview of the main features",
      status: overview ? "met" : "check",
      detail: overview
        ? `Overview phrase found (“${overview}”). Check that it summarises the main trends, not one detail.`
        : "No overview phrase found (for example “Overall, …”). An overview is expected in Task 1.",
    });
    const numbers = (text.match(/\d+(?:[.,]\d+)?\s*%?/g) ?? []).length;
    checks.push({
      id: "data",
      label: "Figures from the task support the description",
      status: numbers >= 3 ? "met" : "check",
      detail: `${numbers} figure${numbers === 1 ? "" : "s"} found. Select key figures rather than listing every one.`,
    });
    const comparison = countAny(text, ["than", "compared", "whereas", "while", "in contrast", "rose", "fell", "increased", "decreased", "remained"]);
    checks.push({
      id: "comparison",
      label: "Comparisons and changes are described",
      status: comparison.length >= 2 ? "met" : "check",
      detail: comparison.length
        ? `Comparison language found: ${comparison.slice(0, 5).join(", ")}.`
        : "No comparison language found (for example “higher than”, “rose”, “whereas”).",
    });
    const opinion = hasAny(text, ["i think", "i believe", "in my opinion", "in my view"]);
    checks.push({
      id: "no-opinion",
      label: "No personal opinion",
      status: opinion ? "check" : "met",
      detail: opinion ? `“${opinion}” found. Task 1 reports the data only; remove opinions.` : "No opinion phrases found.",
    });
  } else {
    const position = hasAny(text, [
      "i believe",
      "in my opinion",
      "in my view",
      "i agree",
      "i disagree",
      "i strongly",
      "i would argue",
      "this essay will argue",
      "this essay argues",
      "i think",
    ]);
    checks.push({
      id: "position",
      label: "Your position is stated",
      status: position ? "met" : "check",
      detail: position
        ? `Position phrase found (“${position}”). Check it answers the exact question asked and stays the same throughout.`
        : "No clear position phrase found. State your view in the introduction and repeat it in the conclusion.",
    });
    const conclusion = hasAny(text, ["in conclusion", "to conclude", "to sum up", "in summary", "overall"]);
    checks.push({
      id: "conclusion",
      label: "A conclusion",
      status: conclusion ? "met" : "check",
      detail: conclusion ? `Conclusion phrase found (“${conclusion}”).` : "No conclusion phrase found (for example “In conclusion, …”).",
    });
    const example = hasAny(text, ["for example", "for instance", "such as", "to illustrate", "a case in point"]);
    checks.push({
      id: "examples",
      label: "Ideas are supported with examples",
      status: example ? "met" : "check",
      detail: example ? `Example phrase found (“${example}”).` : "No example phrase found. Support each main idea with a reason or example.",
    });
    const linkers = countAny(text, LINKERS);
    checks.push({
      id: "linking",
      label: "Varied linking words",
      status: linkers.length >= 3 ? "met" : "check",
      detail: linkers.length
        ? `${linkers.length} different linkers: ${linkers.slice(0, 6).join(", ")}.`
        : "No common linking words found (for example “however”, “therefore”, “in addition”).",
    });
  }

  const contractions = [...new Set((text.match(CONTRACTION) ?? []).map((c) => c.toLowerCase()))];
  checks.push({
    id: "register",
    label: "Formal register (no contractions)",
    status: contractions.length ? "check" : "met",
    detail: contractions.length
      ? `Contractions found: ${contractions.slice(0, 5).join(", ")}. Write them in full in academic writing.`
      : "No contractions found.",
  });

  const repeats = repeatedWords(text);
  checks.push({
    id: "repetition",
    label: "Vocabulary is not heavily repeated",
    status: repeats.length ? "check" : "met",
    detail: repeats.length
      ? `Used five or more times: ${repeats.map((r) => `${r.word} (${r.count})`).join(", ")}. Consider synonyms or pronouns where natural.`
      : "No content word is used five or more times.",
  });

  return { words, minWords, paragraphs, sentences: sentences.length, avgSentenceWords, checks };
}
