/**
 * Achievements are derived from saved activity only. Nothing is awarded by hand.
 * Each rule states exactly what it measures so it can be checked against the data.
 */
export type AchievementInput = {
  completedDays: { day: number; at: Date; activity: string }[];
  fullDays: number;
  readingCompleted: number;
  writingSubmitted: number;
  speakingCompleted: number;
  wordsLearned: number;
  now: Date;
};

export type Achievement = { id: string; title: string; rule: string; earned: boolean };

const DAY = 86_400_000;
const utcDay = (d: Date) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY);

/** Consecutive calendar days with any completed activity, ending today or yesterday. */
export function currentStreak(dates: Date[], now: Date): number {
  const set = new Set(dates.map(utcDay));
  const today = utcDay(now);
  let cursor = set.has(today) ? today : today - 1;
  let n = 0;
  while (set.has(cursor)) {
    n++;
    cursor--;
  }
  return n;
}

export function achievements(input: AchievementInput): Achievement[] {
  const dates = input.completedDays.map((c) => c.at);
  const streak = currentStreak(dates, input.now);
  const anyDay = input.completedDays.length > 0;
  return [
    { id: "first-day", title: "First study day", rule: "Complete any activity once.", earned: anyDay },
    { id: "streak-7", title: "Seven-day streak", rule: "Study on seven days in a row.", earned: streak >= 7 },
    { id: "streak-30", title: "Thirty-day streak", rule: "Study on thirty days in a row.", earned: streak >= 30 },
    { id: "first-reading", title: "First reading", rule: "Submit a reading set.", earned: input.readingCompleted >= 1 },
    { id: "first-writing", title: "First writing task", rule: "Submit a writing task.", earned: input.writingSubmitted >= 1 },
    { id: "first-speaking", title: "First speaking task", rule: "Complete a speaking task (self-reported).", earned: input.speakingCompleted >= 1 },
    { id: "ten-words", title: "Ten words learned", rule: "Mark ten vocabulary words as learned.", earned: input.wordsLearned >= 10 },
    { id: "ten-full-days", title: "Ten full days", rule: "Complete all five activities on ten different days.", earned: input.fullDays >= 10 },
    { id: "thirty-full-days", title: "Thirty full days", rule: "Complete all five activities on thirty different days.", earned: input.fullDays >= 30 },
  ];
}
