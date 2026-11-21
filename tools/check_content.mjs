// Validates the authored content banks: counts, unique ids, MCQ answers in range, rotations.
// Run from web/:  node --experimental-strip-types ../tools/check_content.mjs
// (Imports the TypeScript sources through a tiny "@/..." resolver hook.)
import { register } from "node:module";
import { pathToFileURL } from "node:url";
import path from "node:path";

const src = path.resolve(process.cwd(), "src");
register(
  "data:text/javascript," +
    encodeURIComponent(`
      export async function resolve(spec, ctx, next) {
        if (spec.startsWith("@/")) {
          return next(${JSON.stringify(pathToFileURL(src).href)} + "/" + spec.slice(2) + ".ts", ctx);
        }
        return next(spec, ctx);
      }`),
);

const imp = (p) => import(pathToFileURL(path.join(src, p)).href);
const { READING_PASSAGES, passageForDay } = await imp("lib/reading-passages.ts");
const { VOCABULARY, wordsForDay } = await imp("lib/vocabulary-items.ts");
const { CUE_CARDS, PART1_SETS, cueForDay, part1ForDay } = await imp("lib/speaking-prompts.ts");
const { WRITING_PROMPTS, promptForDay, taskForDay } = await imp("lib/writing-prompts.ts");

let fail = 0;
const check = (ok, msg) => { if (!ok) { fail++; console.log("FAIL", msg); } };
const uniq = (arr, label) => {
  const seen = new Set();
  for (const x of arr) { check(!seen.has(x), `duplicate ${label}: ${x}`); seen.add(x); }
};

// Reading
check(READING_PASSAGES.length >= 30, `reading passages ${READING_PASSAGES.length} < 30`);
uniq(READING_PASSAGES.map((p) => p.id), "passage id");
uniq(READING_PASSAGES.flatMap((p) => p.questions.map((q) => q.id)), "question id");
for (const p of READING_PASSAGES) {
  check(p.questions.length >= 5, `${p.id} has ${p.questions.length} questions`);
  check(p.source === "authored", `${p.id} source`);
  for (const q of p.questions) {
    check(!!q.explanation, `${q.id} no explanation`);
    if (q.type === "mcq") check(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length, `${q.id} answer out of range`);
    else check(["TRUE", "FALSE", "NOT GIVEN"].includes(q.answer), `${q.id} bad tfng answer`);
  }
}
const readingSeen = new Set(Array.from({ length: 180 }, (_, i) => passageForDay(i + 1).id));
check(readingSeen.size === READING_PASSAGES.length, `reading rotation reaches ${readingSeen.size}/${READING_PASSAGES.length}`);

// Vocabulary
check(VOCABULARY.length >= 100, `vocabulary ${VOCABULARY.length} < 100`);
uniq(VOCABULARY.map((v) => v.id), "vocab id");
uniq(VOCABULARY.map((v) => v.word.toLowerCase()), "vocab word");
for (const v of VOCABULARY) check(v.example && v.definition && v.collocations.length > 0, `${v.id} incomplete`);
for (let d = 1; d <= 180; d++) {
  const w = wordsForDay(d);
  check(w.length === 5 && new Set(w.map((x) => x.id)).size === 5, `day ${d} vocab not 5 distinct`);
}
const vocabSeen = new Set(Array.from({ length: 180 }, (_, i) => wordsForDay(i + 1).map((w) => w.id)).flat());
check(vocabSeen.size === VOCABULARY.length, `vocab rotation reaches ${vocabSeen.size}/${VOCABULARY.length}`);

// Speaking
uniq(CUE_CARDS.map((c) => c.id), "cue id");
uniq(PART1_SETS.map((s) => s.id), "part1 id");
for (const c of CUE_CARDS) check(c.points.length >= 3 && c.part3.length >= 2, `${c.id} incomplete`);
const cueSeen = new Set(Array.from({ length: 180 }, (_, i) => cueForDay(i + 1).id));
const p1Seen = new Set(Array.from({ length: 180 }, (_, i) => part1ForDay(i + 1).id));
check(cueSeen.size === CUE_CARDS.length, `cue rotation ${cueSeen.size}/${CUE_CARDS.length}`);
check(p1Seen.size === PART1_SETS.length, `part1 rotation ${p1Seen.size}/${PART1_SETS.length}`);

// Writing
uniq(WRITING_PROMPTS.map((p) => p.id), "writing id");
for (const t of ["task1", "task2"]) {
  const pool = WRITING_PROMPTS.filter((p) => p.task === t);
  const seen = new Set();
  for (let d = 1; d <= 180; d++) if (taskForDay(d) === t) seen.add(promptForDay(d, t).id);
  check(seen.size === pool.length, `${t} rotation reaches ${seen.size}/${pool.length}`);
}
for (let d = 1; d <= 180; d++) check(!!promptForDay(d, taskForDay(d)), `day ${d} has no writing prompt`);

// Answer positions: "always pick the same letter" must not beat chance by much.
const { listeningSetForDay, ALL_LISTENING_SETS } = await imp("lib/listening-items.ts");
const { DIAGNOSTIC_FORMS } = await imp("lib/diagnostic.ts");
const fs = await import("node:fs");

// Listening: ids unique, every set reached by the rotation, and every set has its MP3.
uniq(ALL_LISTENING_SETS.map((s) => s.id), "listening set id");
uniq(ALL_LISTENING_SETS.flatMap((s) => s.questions.map((q) => q.id)), "listening question id");
const listenSeen = new Set(Array.from({ length: 180 }, (_, i) => listeningSetForDay(i + 1).id));
check(listenSeen.size === ALL_LISTENING_SETS.length, `listening rotation reaches ${listenSeen.size}/${ALL_LISTENING_SETS.length}`);
for (const s of ALL_LISTENING_SETS) {
  check(s.questions.length >= 5 && s.transcript.length >= 5, `${s.id} incomplete`);
  check(s.questions.every((q) => q.explanation), `${s.id} missing explanation`);
  check(fs.existsSync(path.join(process.cwd(), "public", "audio", s.audioFile)), `${s.id} has no MP3 at public/audio/${s.audioFile}`);
}

const choiceBanks = {
  reading: READING_PASSAGES.flatMap((p) => p.questions.filter((q) => q.type === "mcq")),
  listening: Array.from({ length: ALL_LISTENING_SETS.length }, (_, i) => listeningSetForDay(i + 1)).flatMap((s) => s.questions),
  diagnostic: DIAGNOSTIC_FORMS.flatMap((f) => [...f.reading.questions.filter((q) => q.type === "mcq"), ...f.listening.questions]),
};
for (const [name, qs] of Object.entries(choiceBanks)) {
  const counts = {};
  for (const q of qs) {
    check(new Set(q.options).size === q.options.length, `${q.id} duplicate options`);
    check(q.answer >= 0 && q.answer < q.options.length, `${q.id} answer out of range`);
    counts[q.answer] = (counts[q.answer] ?? 0) + 1;
  }
  const top = Math.max(...Object.values(counts));
  console.log(`${name} answer positions`, counts);
  check(top / qs.length <= 0.5, `${name}: ${Math.round((top / qs.length) * 100)}% of answers share one position`);
}

console.log(
  `reading ${READING_PASSAGES.length} passages / ${READING_PASSAGES.reduce((n, p) => n + p.questions.length, 0)} questions; ` +
    `vocab ${VOCABULARY.length}; cue cards ${CUE_CARDS.length}; part1 sets ${PART1_SETS.length}; ` +
    `writing task1 ${WRITING_PROMPTS.filter((p) => p.task === "task1").length}, task2 ${WRITING_PROMPTS.filter((p) => p.task === "task2").length}`,
);
console.log(fail ? `${fail} FAILED` : "0 failures");
process.exit(fail ? 1 : 0);
