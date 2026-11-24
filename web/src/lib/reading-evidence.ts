/**
 * Reading coach: after a learner submits, find WHERE in the passage each answer was and say how to do better.
 * Pure functions (no network). The evidence sentence is found by word overlap between the passage and the
 * question, the right answer and its explanation, so it is a strong pointer, not a guarantee.
 */
import type { ReadingPassage, ReadingQuestion } from "@/lib/reading-passages";

export type Evidence = { paragraph: number; sentence: number; text: string; related: boolean };
export type QuestionCoach = { evidence: Evidence | null; tip: string };
export type ReadingCoach = { questions: Record<string, QuestionCoach>; summary: string[] };

const STOP = new Set(
  "the and for are was were that this with from have has had not but can its they them their there what which who whom when where why how into than then also about after before over under more most some any all one two out off her his she him you your our been being does did doing will would could should may might must says said passage text writer according question true false given".split(" "),
);

function stem(w: string): string {
  if (w.length > 5 && w.endsWith("ing")) return w.slice(0, -3);
  if (w.length > 4 && w.endsWith("ed")) return w.slice(0, -2);
  if (w.length > 4 && w.endsWith("es")) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith("s")) return w.slice(0, -1);
  return w;
}

function tokens(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9£\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP.has(w))
    .map(stem);
}

/** Splits a paragraph into sentences (the same split is used to highlight the sentence in the page). */
export function sentences(paragraph: string): string[] {
  return paragraph.split(/(?<=[.!?])\s+/).filter(Boolean);
}

/**
 * Finds the sentence most likely to contain the answer. `blocks` are passage paragraphs or transcript lines.
 * `correct` is the text of the right option (empty for true/false questions).
 */
export function locate(blocks: string[], q: { text: string; explanation: string; correct: string }): { block: number; sentence: number; text: string } | null {
  const qTok = new Set(tokens(q.text));
  const eTok = new Set(tokens(q.explanation));
  const aTok = new Set(tokens(q.correct));
  // Some explanations name the paragraph ("Paragraph 3: ..."): only search there.
  const named = /paragraph\s+(\d+)/i.exec(q.explanation);
  const only = named ? Number(named[1]) - 1 : -1;

  let best: { score: number; p: number; s: number; text: string } | null = null;
  blocks.forEach((para, p) => {
    if (only >= 0 && p !== only) return;
    sentences(para).forEach((text, s) => {
      const words = new Set(tokens(text));
      let score = 0;
      for (const w of words) {
        if (eTok.has(w)) score += 2;
        if (aTok.has(w)) score += 1.5;
        if (qTok.has(w)) score += 1;
      }
      score -= words.size * 0.04;
      if (!best || score > best.score) best = { score, p, s, text };
    });
  });
  if (!best || (best as { score: number }).score < 3) return null;
  const b = best as { p: number; s: number; text: string };
  return { block: b.p, sentence: b.s, text: b.text };
}

function findEvidence(passage: ReadingPassage, q: ReadingQuestion): Evidence | null {
  const hit = locate(passage.paragraphs, { text: q.text, explanation: q.explanation, correct: q.type === "mcq" ? (q.options[q.answer] ?? "") : "" });
  return hit ? { paragraph: hit.block, sentence: hit.sentence, text: hit.text, related: q.type === "tfng" && q.answer === "NOT GIVEN" } : null;
}

function tipFor(q: ReadingQuestion, given: string | undefined, isCorrect: boolean): string {
  if (q.type === "tfng") {
    const base =
      q.answer === "TRUE"
        ? "TRUE means the passage says the same thing in different words. Match the meaning of the sentence, not the exact words."
        : q.answer === "FALSE"
          ? "FALSE means the passage says the opposite. Check numbers, time words (slowly/quickly, more/less) and words like only, all, most."
          : "NOT GIVEN means nothing in the passage proves or disproves it. If you cannot point to a sentence, do not use your own knowledge: it is NOT GIVEN.";
    if (isCorrect || !given) return base;
    if (given === "NOT GIVEN" && q.answer === "FALSE") return `You chose NOT GIVEN, but the passage does give information and it contradicts the statement. ${base}`;
    if (given === "NOT GIVEN" && q.answer === "TRUE") return `You chose NOT GIVEN, but the passage does support it in other words. Look for a paraphrase before giving up. ${base}`;
    if (given === "FALSE" && q.answer === "NOT GIVEN") return `You chose FALSE, but the passage never contradicts it, it is simply silent. FALSE needs a sentence that says the opposite. ${base}`;
    if (given === "TRUE" && q.answer === "NOT GIVEN") return `You chose TRUE, but the passage never says this. Do not agree because it sounds reasonable. ${base}`;
    return `You chose ${given}. ${base}`;
  }
  const base = "Use the key words in the question to find the area, then test every option against the text. Wrong options are often partly true but do not answer this question.";
  return isCorrect ? base : `Read all four options against the sentence above before choosing. ${base}`;
}

export function buildReadingCoach(
  passage: ReadingPassage,
  answers: { id: string; given: string; isCorrect: boolean }[],
  seconds?: number | null,
): ReadingCoach {
  const questions: Record<string, QuestionCoach> = {};
  for (const q of passage.questions) {
    const a = answers.find((x) => x.id === q.id);
    questions[q.id] = { evidence: findEvidence(passage, q), tip: tipFor(q, a?.given, a?.isCorrect ?? false) };
  }

  const wrong = passage.questions.filter((q) => !answers.find((x) => x.id === q.id)?.isCorrect);
  const summary: string[] = [];
  const wrongTf = wrong.filter((q) => q.type === "tfng");
  const wrongMc = wrong.filter((q) => q.type === "mcq");
  if (wrong.length === 0) {
    summary.push("All correct. Next step: do the same passage faster, and for every answer say aloud which sentence proves it.");
  } else {
    if (wrongTf.length) summary.push(`${wrongTf.length} True/False/Not given missed. Before answering, find the sentence and write its paragraph number. If you cannot find one, the answer is NOT GIVEN.`);
    if (wrongMc.length) summary.push(`${wrongMc.length} multiple choice missed. Underline the key words in the question, find them in the passage, then cross out the options that are only partly true.`);
    summary.push("Review the highlighted sentences below: reread each one slowly and notice which words are paraphrased in the question.");
  }
  if (seconds && seconds > 0) {
    const minutes = Math.round(seconds / 60);
    if (minutes > 12) summary.push(`You took about ${minutes} minutes. In the real test you have around 20 minutes per passage of 13 questions, so practise finding the sentence faster by scanning for names, numbers and dates first.`);
  }
  summary.push("Add the questions you missed to your review notebook (they are saved automatically) and redo them in two days.");
  return { questions, summary };
}
