import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export const PROGRAMME_DAYS = 180;
export const DAILY_MINUTES = 120;

/** All activity keys (kept for stats code). Minutes depend on the day's focus: see activitiesForDay. */
export const ACTIVITIES = [
  { key: "reading", label: "Reading", minutes: 55 },
  { key: "listening", label: "Listening", minutes: 55 },
  { key: "writing", label: "Writing", minutes: 55 },
  { key: "speaking", label: "Speaking", minutes: 45, required: true },
  { key: "vocabulary", label: "Vocabulary", minutes: 20, required: true },
] as const;

export type ActivityKey = (typeof ACTIVITIES)[number]["key"];

/** Three-day rotation: Reading + Speaking, Listening + Speaking, Writing + Speaking (each day also has vocabulary). */
export const FOCUS_ORDER = ["reading", "listening", "writing"] as const;
export type FocusKey = (typeof FOCUS_ORDER)[number];

export function focusForDay(day: number): FocusKey {
  return FOCUS_ORDER[(((day - 1) % 3) + 3) % 3];
}

/** 0-based count of how many times this day's focus skill has come round; used to pick content. */
export function occurrenceForDay(day: number): number {
  return Math.floor((day - 1) / 3);
}

/** How much a learner studies each day. Chosen by the learner; 2 hours until they choose. */
export type DailyHours = 1 | 2;
export const DEFAULT_HOURS: DailyHours = 2;

export function dailyMinutes(hours: DailyHours = DEFAULT_HOURS): number {
  return hours * 60;
}

/** Minutes per activity for each plan. Each plan adds up to 60 or 120. */
const PLAN_MINUTES: Record<DailyHours, Record<ActivityKey, number>> = {
  2: { reading: 55, listening: 55, writing: 55, speaking: 45, vocabulary: 20 },
  1: { reading: 30, listening: 30, writing: 30, speaking: 20, vocabulary: 10 },
};

/**
 * Today's activities. 2 hours: focus skill 55 + speaking 45 + vocabulary 20. 1 hour: focus skill 30 + speaking 20 +
 * vocabulary 10. The same three activities in both, so a day is finished the same way whichever plan is chosen.
 */
export function activitiesForDay(day: number, hours: DailyHours = DEFAULT_HOURS) {
  const focus = focusForDay(day);
  return [focus, "speaking", "vocabulary"].map((k) => {
    const a = ACTIVITIES.find((x) => x.key === k)!;
    return { ...a, minutes: PLAN_MINUTES[hours][a.key] };
  });
}

export type SessionStep = { minutes: number; title: string; detail: string };

/** Step-by-step plan for each activity, so the long sessions have structure. */
export const SESSION_PLANS: Record<ActivityKey, { steps: SessionStep[]; resources: { label: string; href: string }[] }> = {
  reading: {
    steps: [
      { minutes: 5, title: "Skim first", detail: "Read the title, first lines of each paragraph and the questions. Predict the topic. No dictionary." },
      { minutes: 25, title: "Timed passage", detail: "Do the passage and questions in the workspace without pausing. Aim to finish in about 20 minutes." },
      { minutes: 15, title: "Error analysis", detail: "For every wrong answer, find the sentence that proves the key and write why you missed it (paraphrase, trap, time)." },
      { minutes: 10, title: "Paraphrase harvest", detail: "Copy 6 useful phrases or paraphrase pairs into your notebook and write one sentence of your own with each." },
    ],
    resources: [
      { label: "IELTS Liz: reading tips", href: "https://ieltsliz.com/ielts-reading-tips/" },
      { label: "British Council LearnEnglish: reading", href: "https://learnenglish.britishcouncil.org/skills/reading" },
      { label: "BBC Future: one long article for reading pace", href: "https://www.bbc.com/future" },
      { label: "IELTS.org: free official sample test questions", href: "https://ielts.org/take-a-test/preparation-resources/sample-test-questions" },
      { label: "British Council: free IELTS practice tests", href: "https://takeielts.britishcouncil.org/take-ielts/prepare/free-ielts-english-practice-tests" },
      { label: "The Guardian Long Read: one long article a week", href: "https://www.theguardian.com/news/series/the-long-read" },
      { label: "Cambridge IELTS 14-19 books (buy/borrow, do under exam timing)", href: "https://www.cambridgeenglish.org/exams-and-tests/ielts/preparation/" },
    ],
  },
  listening: {
    steps: [
      { minutes: 5, title: "Preview", detail: "Read the questions first and underline keywords. Predict the kind of answer each needs (number, name, reason)." },
      { minutes: 10, title: "Listen once", detail: "Play the recording once and answer as you go, like the real test. Speakers use different voices, like an exam dialogue." },
      { minutes: 10, title: "Check and read the transcript", detail: "Submit, then read the transcript and see where each answer was said and how it was paraphrased." },
      { minutes: 15, title: "Dictation", detail: "Replay 3 short lines from the transcript with the line player and write them from memory. Compare spelling and plurals." },
      { minutes: 15, title: "Shadowing", detail: "Play a line, pause, and repeat it with the same rhythm and stress. Then listen to one real BBC clip below." },
    ],
    resources: [
      { label: "BBC 6 Minute English (real voices + transcript)", href: "https://www.bbc.co.uk/learningenglish/english/features/6-minute-english" },
      { label: "British Council LearnEnglish: listening", href: "https://learnenglish.britishcouncil.org/skills/listening" },
      { label: "TED-Ed short lectures with subtitles", href: "https://ed.ted.com/" },
      { label: "BBC Learning English: The English We Speak (3-min clips)", href: "https://www.bbc.co.uk/learningenglish/english/features/the-english-we-speak" },
      { label: "BBC Radio 4 and BBC Sounds: native-speed podcasts", href: "https://www.bbc.co.uk/sounds" },
      { label: "IELTS.org official listening sample audio", href: "https://ielts.org/take-a-test/preparation-resources/sample-test-questions" },
      { label: "Cambridge IELTS 14-19 listening tests with real audio", href: "https://www.cambridgeenglish.org/exams-and-tests/ielts/preparation/" },
      { label: "Lecture practice: Open Yale Courses / Khan Academy lectures", href: "https://oyc.yale.edu/" },
    ],
  },
  writing: {
    steps: [
      { minutes: 5, title: "Plan", detail: "Task 1: pick 3-4 key features and an overview. Task 2: position, two main ideas, one example each." },
      { minutes: 35, title: "Write under time", detail: "Task 1 in 20 minutes or Task 2 in 40. Use the workspace editor and keep to the word minimum." },
      { minutes: 10, title: "Self-check", detail: "Use the automated checklist, then reread once for articles, plurals, tenses and linking words." },
      { minutes: 5, title: "Rewrite one paragraph", detail: "Rewrite your weakest paragraph with better vocabulary and sentence variety. Save the corrections in your notebook." },
    ],
    resources: [
      { label: "IELTS Liz: Task 2 lessons", href: "https://ieltsliz.com/ielts-writing-task-2-lessons/" },
      { label: "British Council LearnEnglish: writing", href: "https://learnenglish.britishcouncil.org/skills/writing" },
      { label: "Official band descriptors (ielts.org)", href: "https://www.ielts.org/for-organisations/ielts-scoring-in-detail" },
      { label: "IELTS Liz: Task 1 lessons (graphs, maps, processes)", href: "https://ieltsliz.com/ielts-writing-task-1-lessons/" },
      { label: "British Council: free IELTS practice tests (writing tasks)", href: "https://takeielts.britishcouncil.org/take-ielts/prepare/free-ielts-english-practice-tests" },
      { label: "LanguageTool: check your essay for errors (free)", href: "https://languagetool.org/" },
      { label: "Academic Phrasebank (Manchester): linking and hedging phrases", href: "https://www.phrasebank.manchester.ac.uk/" },
    ],
  },
  speaking: {
    steps: [
      { minutes: 8, title: "Part 1 warm-up", detail: "Answer the Part 1 questions out loud, 2-3 sentences each: answer, reason, small example." },
      { minutes: 14, title: "Part 2, two attempts", detail: "1 minute prep, 2 minutes talk. Record yourself. Listen back for fillers and pauses, then redo with a different angle." },
      { minutes: 10, title: "Part 3 discussion", detail: "Opinion + reason + example + contrast. Aim for 30-40 seconds per answer." },
      { minutes: 8, title: "Pronunciation", detail: "Shadow 5 sentences from a BBC clip or today's listening. Focus on stress and linking, not speed." },
      { minutes: 5, title: "Review", detail: "Write 3 mistakes and 3 better phrases. Optional: open a Speaking Room with a friend for live practice." },
    ],
    resources: [
      { label: "IELTS Liz: speaking tips", href: "https://ieltsliz.com/ielts-speaking-free-lessons-essential-tips/" },
      { label: "British Council LearnEnglish: speaking", href: "https://learnenglish.britishcouncil.org/skills/speaking" },
      { label: "BBC Learning English: Pronunciation", href: "https://www.bbc.co.uk/learningenglish/english/features/pronunciation" },
      { label: "IELTS Speaking real-style videos (official IELTS channel)", href: "https://www.youtube.com/@IELTS" },
      { label: "Youglish: hear any word or phrase in real speech", href: "https://youglish.com/" },
      { label: "Speechling: free coach feedback on your recordings", href: "https://speechling.com/" },
    ],
  },
  vocabulary: {
    steps: [
      { minutes: 8, title: "Learn today's words", detail: "Study the 5 new words with collocations. Say each aloud inside a sentence." },
      { minutes: 7, title: "Quiz and write", detail: "Do the workspace quiz, then write one sentence per word about your own life." },
      { minutes: 5, title: "Spaced review", detail: "Recall yesterday's and last week's words without looking; re-learn only the ones you missed." },
    ],
    resources: [
      { label: "Academic Word List (Coxhead)", href: "https://www.eapfoundation.com/vocab/academic/awllists/" },
      { label: "Oxford Learner's Dictionaries: collocations and examples", href: "https://www.oxfordlearnersdictionaries.com/" },
      { label: "Anki: free spaced-repetition flashcards", href: "https://apps.ankiweb.net/" },
      { label: "Ozdic: collocations dictionary", href: "https://ozdic.com/" },
    ],
  },
};

/** Step plans for the 1-hour version. Same activities as the 2-hour plan, shorter and more focused. */
export const SESSION_STEPS_1H: Record<ActivityKey, SessionStep[]> = {
  reading: [
    { minutes: 3, title: "Skim first", detail: "Read the title and the questions. Predict the topic. No dictionary." },
    { minutes: 17, title: "Timed passage", detail: "Do the passage and questions in the workspace without pausing." },
    { minutes: 8, title: "Error analysis", detail: "For each wrong answer, find the sentence that proves the key and note why you missed it." },
    { minutes: 2, title: "Paraphrase harvest", detail: "Copy 3 useful paraphrase pairs into your notebook." },
  ],
  listening: [
    { minutes: 3, title: "Preview", detail: "Read the questions first and underline keywords." },
    { minutes: 10, title: "Listen once", detail: "Play the recording once and answer as you go, like the real test." },
    { minutes: 8, title: "Check and read the transcript", detail: "Submit, then see where each answer was said and how it was paraphrased." },
    { minutes: 9, title: "Shadowing", detail: "Play a line, pause, and repeat it with the same rhythm and stress." },
  ],
  writing: [
    { minutes: 3, title: "Plan", detail: "Task 1: pick 3-4 key features and an overview. Task 2: position, two main ideas, one example each." },
    { minutes: 22, title: "Write under time", detail: "Task 1 in about 20 minutes, Task 2 in about 25. The word minimum still applies to submit." },
    { minutes: 5, title: "Self-check", detail: "Use the automated checklist and fix articles, plurals and linking words." },
  ],
  speaking: [
    { minutes: 4, title: "Part 1 warm-up", detail: "Answer the Part 1 questions out loud, 2-3 sentences each." },
    { minutes: 7, title: "Part 2", detail: "1 minute prep, 2 minutes talk. Listen back if you recorded it." },
    { minutes: 6, title: "Part 3 discussion", detail: "Opinion, reason, example. About 30 seconds per answer." },
    { minutes: 3, title: "Review", detail: "Write 3 mistakes and 3 better phrases." },
  ],
  vocabulary: [
    { minutes: 5, title: "Learn today's words", detail: "Study the 5 new words with collocations. Say each aloud in a sentence." },
    { minutes: 3, title: "Quiz and write", detail: "Do the workspace quiz." },
    { minutes: 2, title: "Spaced review", detail: "Recall yesterday's words without looking." },
  ],
};

/** The step plan for an activity in the chosen plan. */
export function sessionStepsFor(key: ActivityKey, hours: DailyHours = DEFAULT_HOURS): SessionStep[] {
  return hours === 1 ? SESSION_STEPS_1H[key] : SESSION_PLANS[key].steps;
}

/**
 * The learner's chosen daily time, or null when they have not chosen yet.
 * Reads the column separately so everything still works before migration 0021 is applied.
 */
export async function loadDailyHours(supabase: SupabaseClient, userId: string): Promise<DailyHours | null> {
  const { data, error } = await supabase.from("user_programmes").select("daily_hours").eq("user_id", userId).maybeSingle();
  if (error) return null;
  const h = (data as { daily_hours?: number | null } | null)?.daily_hours;
  return h === 1 || h === 2 ? h : null;
}

/**
 * Programme day for a start date (YYYY-MM-DD). Day 1 is the start date itself.
 * Returns null when no start date is set. Clamped to 1..180.
 * Note: uses the server's calendar date. Per-user time zones are a later improvement.
 */
export function programmeDayFor(startDate: string | null, today = new Date()): number | null {
  if (!startDate) return null;
  const [y, m, d] = startDate.split("-").map(Number);
  const start = Date.UTC(y, m - 1, d);
  const now = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const diff = Math.floor((now - start) / 86_400_000);
  return Math.min(PROGRAMME_DAYS, Math.max(1, diff + 1));
}

/** Keys of the activities a learner must finish before a day counts as done (focus skill, speaking, vocabulary). */
export function requiredKeysForDay(day: number): ActivityKey[] {
  return activitiesForDay(day).map((a) => a.key);
}

export type DayProgress = {
  /** The learner's day right now: the first unfinished day, never ahead of the calendar. Null until a start date is set. */
  day: number | null;
  /** Where the calendar says they should be (the old, date-only day). Null until a start date is set. */
  scheduleDay: number | null;
  /** Calendar days the learner is behind. 0 when on schedule. */
  behind: number;
  /** First day that is not fully finished (180 when everything is done). Ignores the calendar. */
  frontier: number;
  /** True when every one of the 180 days is finished. */
  allDone: boolean;
  /** Days whose required activities are all completed. */
  completed: Set<number>;
};

/**
 * Pure rule for the day a learner is on.
 * - A day is finished only when its required activities are all completed.
 * - A day waits until it is finished: nobody moves past an unfinished day.
 * - A learner who is behind the calendar works through the missed days in order, each opening as soon as the
 *   previous one is finished.
 * - Nobody runs ahead of the calendar: after finishing today's day, the next one opens tomorrow.
 */
export function dayProgressFrom(
  startDate: string | null,
  rows: { day_number: number; activity: string }[],
  today = new Date(),
): DayProgress {
  const byDay = new Map<number, Set<string>>();
  for (const r of rows) {
    const set = byDay.get(r.day_number) ?? new Set<string>();
    set.add(r.activity);
    byDay.set(r.day_number, set);
  }
  const completed = new Set<number>();
  for (let d = 1; d <= PROGRAMME_DAYS; d++) {
    const got = byDay.get(d);
    if (got && requiredKeysForDay(d).every((k) => got.has(k))) completed.add(d);
  }
  let frontier = 1;
  while (frontier < PROGRAMME_DAYS && completed.has(frontier)) frontier++;
  const allDone = completed.size >= PROGRAMME_DAYS;
  const scheduleDay = programmeDayFor(startDate, today);
  const day = scheduleDay === null ? null : Math.min(frontier, scheduleDay);
  const behind = scheduleDay !== null && day !== null && !completed.has(day) ? Math.max(0, scheduleDay - day) : 0;
  return { day, scheduleDay, behind, frontier, allDone, completed };
}

/** Loads the learner's completed activities and works out their day. Works with the user or the service-role client. */
export async function loadDayProgress(supabase: SupabaseClient, userId: string, startDate: string | null): Promise<DayProgress> {
  const { data } = await supabase
    .from("activity_completions")
    .select("day_number, activity")
    .eq("user_id", userId)
    .eq("status", "completed")
    .limit(2000);
  return dayProgressFrom(startDate, (data ?? []) as { day_number: number; activity: string }[]);
}

/** A day may be opened when it is today's day or earlier, or it was already finished. Later days wait. */
export function isDayUnlocked(p: DayProgress, day: number): boolean {
  if (p.completed.has(day)) return true;
  return day <= (p.day ?? p.frontier);
}

/** Keeps user_programmes.current_day (shown to friends) in step with the learner's real day. */
export async function syncCurrentDay(supabase: SupabaseClient, userId: string): Promise<void> {
  const { data: prog } = await supabase.from("user_programmes").select("start_date, current_day").eq("user_id", userId).maybeSingle();
  if (!prog) return;
  const p = await loadDayProgress(supabase, userId, prog.start_date ?? null);
  const day = p.day ?? 1;
  if (day !== prog.current_day) await supabase.from("user_programmes").update({ current_day: day }).eq("user_id", userId);
}

export type CurriculumDay = {
  day_number: number;
  month_code: string;
  phase_name: string;
  phase_target_band: string;
  day_kind: string;
  source_book: string | null;
  unit_number: number | null;
  unit_title: string | null;
  section_refs: Record<string, string>;
};

export async function loadCurriculumDay(day: number): Promise<CurriculumDay | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("curriculum_days")
    .select("*")
    .eq("day_number", day)
    .maybeSingle();
  return (data as CurriculumDay) ?? null;
}

export const BOOK_NAMES: Record<string, string> = {
  mindset_level1: "Mindset for IELTS Level 1",
  mindset_level2: "Mindset for IELTS Level 2",
  mindset_level3: "Mindset for IELTS Level 3",
};

export const KIND_LABELS: Record<string, string> = {
  unit_study: "Unit study",
  review: "Review checkpoint",
  revision: "Revision",
  mock_exam: "Timed simulation",
  final_readiness: "Final readiness assessment",
};
