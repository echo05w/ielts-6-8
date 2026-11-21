/**
 * Authored writing prompts (original text written for this programme).
 * They are labelled "authored" everywhere they appear. They are not IELTS
 * examination questions and must not be presented as such.
 */
import { WRITING_BANK_2 } from "@/lib/content/writing-bank-2";
export type WritingPrompt = {
  id: string;
  task: "task1" | "task2";
  prompt: string;
  /** Minimum words, following the IELTS Academic convention (150 for Task 1, 250 for Task 2). */
  minWords: number;
  source: "authored";
};

export const WRITING_PROMPTS: WritingPrompt[] = [
  {
    id: "t2-remote-work",
    task: "task2",
    prompt:
      "Some people believe that working from home is the best way for employees to be productive. Others think that working in an office is more effective. Discuss both views and give your own opinion.",
    minWords: 250,
    source: "authored",
  },
  {
    id: "t2-public-transport",
    task: "task2",
    prompt:
      "Many cities are struggling with traffic congestion. Some people think the best solution is to build more roads, while others believe public transport should be improved instead. Which approach do you think is more effective?",
    minWords: 250,
    source: "authored",
  },
  {
    id: "t2-childhood-technology",
    task: "task2",
    prompt:
      "Children today spend a great deal of time using smartphones and tablets. What are the advantages and disadvantages of this for children's development? Give reasons and examples.",
    minWords: 250,
    source: "authored",
  },
  {
    id: "t2-history-curriculum",
    task: "task2",
    prompt:
      "Some people argue that schools should spend more time teaching history, while others think that subjects such as science and technology are more useful. To what extent do you agree or disagree?",
    minWords: 250,
    source: "authored",
  },
  {
    id: "t1-city-visitors",
    task: "task1",
    prompt:
      "The table below shows the number of visitors (in thousands) to four museums in a city in 2019 and 2024.\n\nMuseum A: 320 → 410\nMuseum B: 280 → 265\nMuseum C: 150 → 230\nMuseum D: 90 → 85\n\nSummarise the information by selecting and reporting the main features, and make comparisons where relevant.",
    minWords: 150,
    source: "authored",
  },
  {
    id: "t1-energy-mix",
    task: "task1",
    prompt:
      "The pie charts show the share of electricity generated from different sources in a country in 2010 and 2025. Coal fell from 60% to 25%, gas rose from 15% to 30%, renewables rose from 5% to 35%, and nuclear remained at 20% in both years.\n\nSummarise the information by selecting and reporting the main features, and make comparisons where relevant.",
    minWords: 150,
    source: "authored",
  },
  ...WRITING_BANK_2,
];

/**
 * Deterministic choice: the same day always gets the same prompt for a given task.
 * Each task runs on alternate days, so count only that task's days: day 1 → 0, day 3 → 1, …
 * (Using day % pool.length here would only ever reach half the prompts.)
 */
export function promptForDay(day: number, task: "task1" | "task2"): WritingPrompt {
  const pool = WRITING_PROMPTS.filter((p) => p.task === task);
  // Writing is the focus skill every third day; its occurrences alternate Task 1 / Task 2.
  const nth = Math.floor(Math.floor((day - 1) / 3) / 2);
  return pool[nth % pool.length];
}

/** Writing comes round every third day; its occurrences alternate Task 1 and Task 2. */
export function taskForDay(day: number): "task1" | "task2" {
  return Math.floor((day - 1) / 3) % 2 === 0 ? "task1" : "task2";
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}
