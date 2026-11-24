/**
 * Performance Intelligence: turns data the app already stores into "why isn't my score improving".
 * Pure functions (no network, no secrets). Every band here is an ESTIMATE from practice, never an official result.
 * Speaking is never scored (we cannot judge pronunciation from text), so it is tracked by practice volume only.
 */
import { rawToBand } from "@/lib/band";
import { errorTag } from "@/lib/mistakes";

export type ScoredSkill = "reading" | "listening" | "writing";
export const SCORED: ScoredSkill[] = ["reading", "listening", "writing"];

const DAY = 86_400_000;
const half = (n: number) => Math.round(n * 2) / 2;
const clamp = (n: number) => Math.min(9, Math.max(0, n));

export type PerfInput = {
  now: number;
  completions: { activity: string; completed_at: string | null; duration_seconds: number | null; score_objective: number | null }[];
  mocks: { taken_at: string; reading_band: number; listening_band: number }[];
  diags: { completed_at: string; reading_correct: number; reading_total: number; listening_correct: number | null; listening_total: number | null }[];
  writing: { created_at: string; output: unknown }[];
  mistakes: { kind: string; item_id: string; prompt: string; reps: number; mastered: boolean; created_at: string; due_at: string }[];
};

type Point = { at: number; band: number };

export type SkillStat = {
  skill: ScoredSkill | "speaking";
  band: number | null; // mean of the latest (up to) three scored results
  n: number; // scored results ever
  slope30: number | null; // band change per 30 days, null without enough data
  sessions30: number; // completed sessions in the last 30 days
};

export type Reason = { title: string; detail: string; level: "high" | "medium" | "low" };

export type Performance = {
  skills: SkillStat[];
  weakest: ScoredSkill | null;
  predicted: { low: number; high: number; basedOn: ScoredSkill[]; solid: boolean } | null;
  momentum: number | null; // overall band change per 30 days
  daily: { label: string; minutes: number; count: number }[]; // last 30 days, oldest first
  total30: { minutes: number; sessions: number; activeDays: number };
  reasons: Reason[];
  writingTags: { tag: string; count: number; original: string; suggestion: string }[];
  stubborn: { text: string; kind: string; days: number }[];
  hotspots: { title: string; kind: string; count: number }[];
  readingTypes: { tfng: number; mcq: number };
  overdue: number;
};

function time(s: string | null): number {
  const t = s ? Date.parse(s) : NaN;
  return Number.isFinite(t) ? t : NaN;
}

function pct(correct: number, total: number): number {
  return total > 0 ? (correct / total) * 100 : 0;
}

function skillPoints(skill: ScoredSkill, input: PerfInput): Point[] {
  const out: Point[] = [];
  if (skill === "reading" || skill === "listening") {
    for (const c of input.completions) {
      const at = time(c.completed_at);
      if (c.activity === skill && c.score_objective !== null && Number.isFinite(at)) out.push({ at, band: rawToBand(skill, Number(c.score_objective), 100) });
    }
    for (const m of input.mocks) {
      const at = time(m.taken_at);
      if (Number.isFinite(at)) out.push({ at, band: Number(skill === "reading" ? m.reading_band : m.listening_band) });
    }
    for (const d of input.diags) {
      const at = time(d.completed_at);
      if (!Number.isFinite(at)) continue;
      if (skill === "reading") out.push({ at, band: rawToBand("reading", pct(d.reading_correct, d.reading_total), 100) });
      else if (d.listening_total) out.push({ at, band: rawToBand("listening", pct(d.listening_correct ?? 0, d.listening_total), 100) });
    }
  } else {
    for (const w of input.writing) {
      const o = w.output as { band_low?: unknown; band_high?: unknown } | null;
      const lo = Number(o?.band_low);
      const hi = Number(o?.band_high);
      const at = time(w.created_at);
      if (Number.isFinite(lo) && Number.isFinite(hi) && Number.isFinite(at)) out.push({ at, band: (lo + hi) / 2 });
    }
  }
  return out.sort((a, b) => a.at - b.at);
}

/** Least-squares slope of band over time, scaled to "per 30 days". Needs 3+ points spanning a week. */
function slope30(points: Point[], now: number): number | null {
  const pts = points.filter((p) => p.at >= now - 30 * DAY);
  if (pts.length < 3) return null;
  const span = pts[pts.length - 1].at - pts[0].at;
  if (span < 7 * DAY) return null;
  const xs = pts.map((p) => (p.at - pts[0].at) / DAY);
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
  const my = pts.reduce((a, p) => a + p.band, 0) / pts.length;
  const den = xs.reduce((a, x) => a + (x - mx) ** 2, 0);
  if (den === 0) return null;
  const num = xs.reduce((a, x, i) => a + (x - mx) * (pts[i].band - my), 0);
  return Math.round((num / den) * 30 * 10) / 10;
}

export function analyse(input: PerfInput): Performance {
  const { now } = input;
  const since30 = now - 30 * DAY;

  // ---- per skill ----
  const pointsBySkill = Object.fromEntries(SCORED.map((s) => [s, skillPoints(s, input)])) as Record<ScoredSkill, Point[]>;
  const sessions30 = (activity: string) =>
    input.completions.filter((c) => c.activity === activity && time(c.completed_at) >= since30).length;

  const skills: SkillStat[] = SCORED.map((skill) => {
    const pts = pointsBySkill[skill];
    const last = pts.slice(-3);
    return {
      skill,
      band: last.length ? half(last.reduce((a, p) => a + p.band, 0) / last.length) : null,
      n: pts.length,
      slope30: slope30(pts, now),
      sessions30: sessions30(skill),
    };
  });
  skills.push({ skill: "speaking", band: null, n: 0, slope30: null, sessions30: sessions30("speaking") });

  const scored = skills.filter((s): s is SkillStat & { skill: ScoredSkill; band: number } => s.skill !== "speaking" && s.band !== null);
  const weakestStat = [...scored].sort((a, b) => a.band - b.band || (a.slope30 ?? 0) - (b.slope30 ?? 0))[0];
  const weakest = weakestStat?.skill ?? null;

  // ---- predicted range ----
  let predicted: Performance["predicted"] = null;
  if (scored.length) {
    const overall = half(scored.reduce((a, s) => a + s.band, 0) / scored.length);
    const solid = scored.length >= 2 && scored.every((s) => s.n >= 3);
    const pad = solid ? 0.5 : 1;
    predicted = { low: clamp(half(overall - pad)), high: clamp(half(overall + pad)), basedOn: scored.map((s) => s.skill), solid };
  }
  const momentum = slope30(
    SCORED.flatMap((s) => pointsBySkill[s]).sort((a, b) => a.at - b.at),
    now,
  );

  // ---- last 30 days ----
  const startDay = Math.floor(now / DAY) - 29;
  const dailyMap = new Map<number, { minutes: number; count: number }>();
  for (const c of input.completions) {
    const at = time(c.completed_at);
    if (!Number.isFinite(at) || at < since30) continue;
    const d = Math.floor(at / DAY);
    const cur = dailyMap.get(d) ?? { minutes: 0, count: 0 };
    cur.minutes += Math.round((c.duration_seconds ?? 0) / 60);
    cur.count += 1;
    dailyMap.set(d, cur);
  }
  const daily = Array.from({ length: 30 }, (_, i) => {
    const d = startDay + i;
    const v = dailyMap.get(d) ?? { minutes: 0, count: 0 };
    const date = new Date(d * DAY);
    return { label: `${date.getUTCDate()}/${date.getUTCMonth() + 1}`, ...v };
  });
  const total30 = {
    minutes: daily.reduce((a, d) => a + d.minutes, 0),
    sessions: daily.reduce((a, d) => a + d.count, 0),
    activeDays: daily.filter((d) => d.count > 0).length,
  };

  // ---- repeated errors ----
  const tagMap = new Map<string, { count: number; original: string; suggestion: string }>();
  for (const w of input.writing) {
    const corr = (w.output as { corrections?: { original?: string; suggestion?: string; reason?: string }[] } | null)?.corrections;
    if (!Array.isArray(corr)) continue;
    for (const c of corr) {
      if (!c?.original || !c?.suggestion) continue;
      const tag = errorTag(String(c.reason ?? ""));
      const cur = tagMap.get(tag) ?? { count: 0, original: String(c.original), suggestion: String(c.suggestion) };
      cur.count += 1;
      tagMap.set(tag, cur);
    }
  }
  const writingTags = [...tagMap.entries()]
    .map(([tag, v]) => ({ tag, ...v }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const open = input.mistakes.filter((m) => !m.mastered);
  const stubborn = open
    .filter((m) => m.reps <= 1 && now - time(m.created_at) >= 7 * DAY)
    .sort((a, b) => time(a.created_at) - time(b.created_at))
    .slice(0, 5)
    .map((m) => ({ text: m.prompt.replace(/^\[[^\]]*\]\s*/, "").slice(0, 140), kind: m.kind, days: Math.floor((now - time(m.created_at)) / DAY) }));

  const hot = new Map<string, { title: string; kind: string; count: number }>();
  for (const m of input.mistakes) {
    if (m.kind === "writing") continue;
    const key = `${m.kind}:${m.item_id.split(":")[0]}`;
    const title = /^\[(?:Reading|Listening): ([^\]]+)\]/.exec(m.prompt)?.[1] ?? m.item_id.split(":")[0];
    const cur = hot.get(key) ?? { title, kind: m.kind, count: 0 };
    cur.count += 1;
    hot.set(key, cur);
  }
  const hotspots = [...hot.values()].filter((h) => h.count >= 2).sort((a, b) => b.count - a.count).slice(0, 3);

  const readingMistakes = input.mistakes.filter((m) => m.kind === "reading");
  const tfng = readingMistakes.filter((m) => m.prompt.includes("True / False / Not given")).length;
  const readingTypes = { tfng, mcq: readingMistakes.length - tfng };
  const overdue = open.filter((m) => time(m.due_at) <= now).length;

  // ---- why it is not improving ----
  const reasons: Reason[] = [];
  const name = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  const scoredN = scored.reduce((a, s) => a + s.n, 0);
  if (scoredN < 3) {
    reasons.push({ title: "Not enough scored practice yet", detail: "Complete reading and listening sessions, a mock test or an AI-checked essay. With three or more results the app can see a trend.", level: "high" });
  }
  if (weakestStat) {
    const gap = Math.round((8 - weakestStat.band) * 2) / 2;
    reasons.push({
      title: `${name(weakestStat.skill)} is your weakest skill`,
      detail: `Recent estimate about band ${weakestStat.band.toFixed(1)}, ${gap > 0 ? `${gap.toFixed(1)} below your target of 8` : "at your target"}. Put your extra effort here first.`,
      level: gap >= 1.5 ? "high" : "medium",
    });
  }
  for (const s of scored) {
    if (s.slope30 !== null && s.slope30 <= 0.1) {
      reasons.push({ title: `${name(s.skill)} has not moved in 30 days`, detail: `Change over 30 days: ${s.slope30 > 0 ? "+" : ""}${s.slope30.toFixed(1)} band. Same practice, same result: change the method (review mistakes, slow down, shadow the answers).`, level: "high" });
    }
  }
  for (const s of skills) {
    if (s.sessions30 < 6) {
      reasons.push({
        title: `Only ${s.sessions30} ${s.skill} session${s.sessions30 === 1 ? "" : "s"} in 30 days`,
        detail: "Each skill comes up about every third day, so ten sessions a month is the plan. Fewer than six rarely moves a band.",
        level: s.sessions30 < 3 ? "high" : "medium",
      });
    }
  }
  if (overdue >= 8) {
    reasons.push({ title: `${overdue} mistakes are waiting for review`, detail: "Mistakes repeat when they are not reviewed. Ten minutes in the review notebook beats a new exercise.", level: overdue >= 20 ? "high" : "medium" });
  }
  if (writingTags[0] && writingTags[0].count >= 3) {
    reasons.push({ title: `"${writingTags[0].tag}" keeps coming back in your writing`, detail: `${writingTags[0].count} corrections of this type. Example: "${writingTags[0].original}" → "${writingTags[0].suggestion}".`, level: "high" });
  }
  if (stubborn.length >= 3) {
    reasons.push({ title: `${stubborn.length}+ questions are still wrong after a week`, detail: "These are the ones to study, not skip. See them below.", level: "medium" });
  }
  const order = { high: 0, medium: 1, low: 2 } as const;
  reasons.sort((a, b) => order[a.level] - order[b.level]);

  return { skills, weakest, predicted, momentum, daily, total30, reasons: reasons.slice(0, 6), writingTags, stubborn, hotspots, readingTypes, overdue };
}
