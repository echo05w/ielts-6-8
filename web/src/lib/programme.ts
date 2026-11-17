import { createClient } from "@/lib/supabase/server";

export const PROGRAMME_DAYS = 180;
export const DAILY_MINUTES = 60;

export const ACTIVITIES = [
  { key: "listening", label: "Listening", minutes: 15 },
  { key: "reading", label: "Reading", minutes: 15 },
  { key: "writing", label: "Writing", minutes: 15 },
  { key: "speaking", label: "Speaking", minutes: 10, required: true },
  { key: "vocabulary", label: "Vocabulary", minutes: 5, required: true },
] as const;

export type ActivityKey = (typeof ACTIVITIES)[number]["key"];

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
