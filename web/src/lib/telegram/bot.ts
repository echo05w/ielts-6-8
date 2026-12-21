/**
 * Telegram practice bot: reading, listening, vocabulary, writing and speaking in chat.
 * Uses the same banks, scoring and tables as the website, so progress is shared.
 * Runs with the service-role client (no browser session), so EVERY query filters by the linked user_id.
 */
import { createAdminClient } from "@/lib/supabase/admin";
import { esc, send, sendAudio, answerCallback, clearButtons, getFileBytes, siteUrl, type Keyboard } from "@/lib/telegram/api";
import { transcribeAudio } from "@/lib/ai/transcribe";
import { BOB_DAILY_LIMIT, BOB_MAX_INPUT, BOB_SCHEMA, bobInput, bobSystem, cleanHistory, validateBob, type BobLang } from "@/lib/ai/bob";
import { featureCallback, featureCommand, featureMessage } from "@/lib/telegram/features";

/** Labels of the persistent menu buttons, mapped back to commands. */
const MENU_MAP: Record<string, string> = {
  "📅 Today": "/today",
  "🔁 Review": "/review",
  "🃏 Cards": "/cards",
  "⚡ Quick 5": "/quick",
  "🐱 Bob": "/bob",
  "🎤 Say a word": "/say",
  "⏱ Timer": "/timer",
  "📊 Progress": "/progress",
};
import { gradeMistake, listeningMistakes, readingMistakes, saveMistakes, writingMistakes } from "@/lib/mistakes";
import { PROGRAMME_DAYS, activitiesForDay, dailyMinutes, focusForDay, loadDailyHours, loadDayProgress, syncCurrentDay, type ActivityKey, type DailyHours, type DayProgress } from "@/lib/programme";
import { passageForDay, scoreReading } from "@/lib/reading-passages";
import { listeningSetForDay, scoreListening } from "@/lib/listening-items";
import { VOCABULARY, wordsForDay } from "@/lib/vocabulary-items";
import { promptForDay, taskForDay, countWords } from "@/lib/writing-prompts";
import { cueForDay, part1ForDay } from "@/lib/speaking-prompts";
import { writingFeedback } from "@/lib/writing-feedback";
import { AiError, aiConfigured, generateJson } from "@/lib/ai/gemini";
import {
  AI_DAILY_LIMIT,
  SPEAKING_MAX_CHARS,
  SPEAKING_MIN_WORDS,
  SPEAKING_SCHEMA,
  WRITING_SCHEMA,
  speakingMockPrompt,
  speakingPrompt,
  validateSpeaking,
  validateWriting,
  writingPrompt,
} from "@/lib/ai/feedback";

type Msg = {
  chat: { id: number; type?: string };
  text?: string;
  voice?: { file_id: string; duration?: number; file_size?: number };
  audio?: unknown;
  photo?: { file_id: string; file_size?: number }[];
};
type Callback = { id: string; data?: string; message?: { message_id: number; chat: { id: number } } };
export type Update = { message?: Msg; callback_query?: Callback };

type Quiz = { id: string; text: string; options: string[]; correct: string; explanation: string; tf?: boolean };
type QuizState = { act: "reading" | "listening" | "vocab"; day: number; qi: number; ans: Record<string, string>; t0: number };
type TextState = { act: "writing" | "speaking"; day: number; t0: number };
type SMockTurn = { part: 1 | 2 | 3; question: string };
type SMockState = {
  act: "smock";
  day: number;
  i: number;
  turns: SMockTurn[];
  ans: { part: number; question: string; text: string; secs: number }[];
  t0: number;
};
type State = QuizState | TextState | SMockState | { act?: undefined };

const TF = ["TRUE", "FALSE", "NOT GIVEN"];
const LETTERS = ["A", "B", "C", "D", "E"];
const ACT_OF: Record<string, ActivityKey> = { reading: "reading", listening: "listening", vocab: "vocabulary", writing: "writing", speaking: "speaking" };

const db = () => createAdminClient();

// ---------- state ----------
async function getState(chat: number): Promise<State> {
  const { data } = await db().from("telegram_state").select("state").eq("chat_id", chat).maybeSingle();
  return (data?.state as State) ?? {};
}
async function setState(chat: number, state: State) {
  await db().from("telegram_state").upsert({ chat_id: chat, state, updated_at: new Date().toISOString() });
}

// ---------- quiz builders ----------
function readingQuiz(day: number) {
  const p = passageForDay(day);
  const qs: Quiz[] = p.questions.map((q) =>
    q.type === "tfng"
      ? { id: q.id, text: q.text, options: TF, correct: q.answer, explanation: q.explanation, tf: true }
      : { id: q.id, text: q.text, options: q.options, correct: String(q.answer), explanation: q.explanation },
  );
  return { passage: p, qs };
}
function listeningQuiz(day: number) {
  const s = listeningSetForDay(day);
  const qs: Quiz[] = s.questions.map((q) => ({ id: q.id, text: q.text, options: q.options, correct: String(q.answer), explanation: q.explanation }));
  return { set: s, qs };
}
function vocabQuiz(day: number) {
  const words = wordsForDay(day);
  const qs: Quiz[] = words.map((w, i) => {
    const pool = VOCABULARY.filter((v) => v.id !== w.id);
    const start = (day * 11 + i * 7) % pool.length;
    const distractors = [0, 1, 2].map((k) => pool[(start + k * 13) % pool.length].word);
    const at = (day + i) % 4;
    const options = [...distractors];
    options.splice(at, 0, w.word);
    return { id: w.id, text: `Which word means: "${w.definition}"?`, options, correct: String(at), explanation: `${w.word}: ${w.example}` };
  });
  return { words, qs };
}

function renderQuestion(q: Quiz, i: number, total: number): { html: string; kb: Keyboard } {
  const lines = q.tf ? "" : "\n\n" + q.options.map((o, k) => `${LETTERS[k]}. ${esc(o)}`).join("\n");
  const html = `<b>Question ${i + 1} of ${total}</b>\n${esc(q.text)}${lines}`;
  const kb: Keyboard = q.tf
    ? [q.options.map((o, k) => ({ text: o, callback_data: `a:${i}:${k}` }))]
    : [q.options.map((_, k) => ({ text: LETTERS[k], callback_data: `a:${i}:${k}` }))];
  return { html, kb };
}

// ---------- user and day ----------
async function linkedUser(chat: number): Promise<string | null> {
  const { data } = await db().from("telegram_links").select("user_id").eq("chat_id", chat).maybeSingle();
  return data?.user_id ?? null;
}
/**
 * The learner's day: the first unfinished day, never ahead of the calendar. A day waits until it is finished, and a
 * learner who missed days works through them in order. Same rule as the website (lib/programme.ts).
 */
async function progressFor(userId: string): Promise<DayProgress> {
  const { data } = await db().from("user_programmes").select("start_date").eq("user_id", userId).maybeSingle();
  return loadDayProgress(db(), userId, data?.start_date ?? null);
}
/** The learner's chosen daily time (1 or 2 hours), or null if they have not chosen yet. */
async function hoursFor(userId: string): Promise<DailyHours | null> {
  return loadDailyHours(db(), userId);
}
const HOURS_KB: Keyboard = [[{ text: "1 hour a day", callback_data: "hrs:1" }, { text: "2 hours a day", callback_data: "hrs:2" }]];
async function setHours(chat: number, userId: string, hours: DailyHours) {
  const { data, error } = await db().from("user_programmes").update({ daily_hours: hours }).eq("user_id", userId).select("user_id");
  if (error) return send(chat, "I could not save that yet. The site owner needs to apply the database update (migration 0021).");
  if (!data || data.length === 0) await db().from("user_programmes").insert({ user_id: userId, daily_hours: hours });
  await send(chat, `✅ Plan set: <b>${hours} hour${hours === 1 ? "" : "s"} a day</b>. You can change it any time with /plan.`);
  return showToday(chat, userId);
}
async function showPlanChoice(chat: number, userId: string) {
  const cur = await hoursFor(userId);
  await send(
    chat,
    `<b>How long can you study each day?</b>\n\n<b>1 hour</b>: focus skill 30 min, speaking 20 min, vocabulary 10 min.\n<b>2 hours</b>: focus skill 55 min, speaking 45 min, vocabulary 20 min.\n\nBoth plans have the same three parts, and a day is finished when all three are done. ${cur ? `Your plan now: ${cur} hour${cur === 1 ? "" : "s"}.` : "Until you choose, I use the 2-hour plan."}`,
    HOURS_KB,
  );
}
async function dayFor(userId: string): Promise<number | null> {
  return (await progressFor(userId)).day;
}
async function completedSet(userId: string, day: number): Promise<Set<string>> {
  const { data } = await db().from("activity_completions").select("activity, status").eq("user_id", userId).eq("day_number", day);
  return new Set((data ?? []).filter((r) => r.status === "completed").map((r) => r.activity as string));
}
async function complete(userId: string, day: number, activity: ActivityKey, seconds: number, extra: { score?: number; details?: unknown } = {}) {
  const done = await completedSet(userId, day);
  if (done.has(activity)) return false; // already recorded on the website or earlier: this run is practice only
  await db().from("activity_completions").upsert(
    {
      user_id: userId,
      day_number: day,
      activity,
      status: "completed",
      completed_at: new Date().toISOString(),
      duration_seconds: Math.min(Math.max(Math.round(seconds), 0), 4 * 60 * 60),
      ...(extra.score !== undefined ? { score_objective: extra.score } : {}),
      ...(extra.details ? { details: extra.details } : {}),
    },
    { onConflict: "user_id,day_number,activity" },
  );
  await syncCurrentDay(db(), userId);
  return true;
}

async function aiAllowed(userId: string): Promise<string | null> {
  if (!aiConfigured()) return "AI feedback is not switched on for this site.";
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const { count, error } = await db().from("ai_feedback").select("id", { count: "exact", head: true }).eq("user_id", userId).gte("created_at", since);
  if (error) return "AI feedback is not set up yet.";
  if ((count ?? 0) >= AI_DAILY_LIMIT) return `You have used today's ${AI_DAILY_LIMIT} AI requests.`;
  return null;
}

// ---------- screens ----------
const HELP =
  "<b>IELTS 6→8 bot</b>\n/today – today's plan (a day waits until you finish it)\n/plan – choose 1 hour or 2 hours a day\n/reading /listening /vocab /writing /speaking – start an activity\n/review – spaced review of your past mistakes\n/week – your weekly report\n/speakmock – full speaking mock (Parts 1–3, voice notes)\n/bob – ask Bob the Cat, or just type your question (he remembers the chat; /forget clears it)\n/lang uz | ru | en – Bob explains in Uzbek, Russian or English\n/cards – vocabulary flashcards\n/quick – Quick 5 daily quiz with a streak\n/say – say-a-word pronunciation check (voice note)\n/timer 25 – focus timer\n📷 Send a photo of handwriting and I will read it and give feedback\n/menu – show the menu buttons\n/progress – your numbers\n/reminders – daily reminder on or off\n/unlink – disconnect this chat\n\nAutomated practice only. Scores here are practice scores, not official IELTS results.";

async function showToday(chat: number, userId: string) {
  const progress = await progressFor(userId);
  const day = progress.day;
  if (!day) return send(chat, `Set your programme start date on the website first: ${siteUrl()}/profile`);
  const done = await completedSet(userId, day);
  const chosen = await hoursFor(userId);
  const hours: DailyHours = chosen ?? 2;
  const acts = activitiesForDay(day, hours);
  if (acts.every((a) => done.has(a.key))) {
    return send(chat, `✅ <b>Day ${day} is finished.</b> ${day >= PROGRAMME_DAYS ? "That was the last day of the programme!" : `Day ${day + 1} opens tomorrow.`}`);
  }
  const catchUp =
    progress.behind > 0
      ? `⏪ <b>You are ${progress.behind} day${progress.behind === 1 ? "" : "s"} behind.</b> Finish this day first. The next missed day opens as soon as this one is done.\n\n`
      : "";
  const list = acts.map((a) => `${done.has(a.key) ? "✅" : "▫️"} ${a.label} · ${a.minutes} min`).join("\n");
  const cmd: Record<string, string> = { reading: "reading", listening: "listening", writing: "writing", speaking: "speaking", vocabulary: "vocab" };
  await send(
    chat,
    `${catchUp}<b>Day ${day} · ${focusForDay(day)} + speaking + vocabulary</b>\n\n${list}\n\nTotal ${dailyMinutes(hours)} minutes (${hours}-hour plan${chosen === null ? ", until you choose with /plan" : ""}). The day is finished when all three are done; it waits until then. Open the website for the full step-by-step session plan:\n${siteUrl()}/programme/${day}`,
    [
      ...acts.map((a) => [{ text: `${done.has(a.key) ? "Redo" : "Start"} ${a.label}`, callback_data: `go:${cmd[a.key]}` }]),
      ...(chosen === null ? HOURS_KB : [[{ text: "Change plan (1 or 2 hours)", callback_data: "go:plan" }]]),
    ],
  );
}

async function startQuiz(chat: number, userId: string, act: "reading" | "listening" | "vocab") {
  const day = await dayFor(userId);
  if (!day) return send(chat, `Set your programme start date on the website first: ${siteUrl()}/profile`);
  let qs: Quiz[];
  if (act === "reading") {
    const r = readingQuiz(day);
    qs = r.qs;
    await send(chat, `<b>Reading · ${esc(r.passage.title)}</b>\nRead the passage, then answer ${qs.length} questions.\n\n${r.passage.paragraphs.map(esc).join("\n\n")}`);
  } else if (act === "listening") {
    const l = listeningQuiz(day);
    qs = l.qs;
    await send(chat, `<b>Listening · ${esc(l.set.title)}</b>\nListen once, like the exam, then answer ${qs.length} questions. Tip: for multi-voice playback open the website.`);
    const ok = await sendAudio(chat, `${siteUrl()}/audio/${l.set.audioFile}`, l.set.title);
    if (!ok) await send(chat, `The audio could not be sent here. Listen on the website: ${siteUrl()}/programme/${day}/listening`);
  } else {
    const v = vocabQuiz(day);
    qs = v.qs;
    await send(
      chat,
      `<b>Vocabulary · today's 5 words</b>\n\n` +
        v.words.map((w) => `<b>${esc(w.word)}</b> (${esc(w.partOfSpeech)}): ${esc(w.definition)}\n<i>${esc(w.example)}</i>\nCollocations: ${esc(w.collocations.join(", "))}`).join("\n\n") +
        "\n\nNow a quick quiz.",
    );
  }
  await setState(chat, { act, day, qi: 0, ans: {}, t0: Date.now() });
  const first = renderQuestion(qs[0], 0, qs.length);
  await send(chat, first.html, first.kb);
}

async function startWriting(chat: number, userId: string) {
  const day = await dayFor(userId);
  if (!day) return send(chat, `Set your programme start date on the website first: ${siteUrl()}/profile`);
  const task = taskForDay(day);
  const p = promptForDay(day, task);
  await setState(chat, { act: "writing", day, t0: Date.now() });
  await send(
    chat,
    `<b>Writing · ${task === "task1" ? "Task 1" : "Task 2"} · ${task === "task1" ? 20 : 40} minutes</b>\n\n${esc(p.prompt)}\n\nWrite at least <b>${p.minWords} words</b>. Plan for 5 minutes first, then send your whole answer as ONE message (paragraphs separated by a blank line).`,
  );
}

async function startSpeaking(chat: number, userId: string) {
  const day = await dayFor(userId);
  if (!day) return send(chat, `Set your programme start date on the website first: ${siteUrl()}/profile`);
  const cue = cueForDay(day);
  const p1 = part1ForDay(day);
  await setState(chat, { act: "speaking", day, t0: Date.now() });
  await send(
    chat,
    `<b>Speaking · 45 minutes</b>\n\n<b>Part 1: ${esc(p1.topic)}</b>\n${p1.questions.map((q) => "• " + esc(q)).join("\n")}\n\n<b>Part 2</b>: Describe ${esc(cue.topic)}\nYou should say:\n${cue.points.map((q) => "• " + esc(q)).join("\n")}\n(1 minute to prepare, 2 minutes to talk. Record yourself on your phone and listen back.)\n\n<b>Part 3</b>\n${cue.part3.map((q) => "• " + esc(q)).join("\n")}\n\nI cannot hear audio yet. For AI comments, type roughly what you said in Part 2 (at least ${SPEAKING_MIN_WORDS} words) and send it. When you finish, tap Done.`,
    [[{ text: "Done (self-report)", callback_data: "spk:done" }]],
  );
}

async function finishQuiz(chat: number, userId: string, st: QuizState, qs: Quiz[]) {
  const seconds = (Date.now() - st.t0) / 1000;
  let correct = 0;
  const wrong: string[] = [];
  qs.forEach((q, i) => {
    const given = st.ans[q.id];
    if (given === q.correct) correct++;
    else wrong.push(`${i + 1}. ${esc(q.text)}\nCorrect: <b>${esc(q.tf ? q.options[Number(q.correct)] : q.options[Number(q.correct)])}</b>. ${esc(q.explanation)}`);
  });
  const percent = Math.round((correct / qs.length) * 100);

  let saved = false;
  const activity = ACT_OF[st.act];
  if (st.act === "reading") {
    const p = passageForDay(st.day);
    const a: Record<string, string> = {};
    qs.forEach((q) => {
      const g = st.ans[q.id];
      a[q.id] = g === undefined ? "" : q.tf ? TF[Number(g)] : g;
    });
    const r = scoreReading(p, a);
    saved = await complete(userId, st.day, "reading", seconds, { score: r.percent, details: { passage_id: p.id, correct: r.correct, total: r.total, answers: r.detail, via: "telegram" } });
    await saveMistakes(db(), userId, readingMistakes(p, a));
  } else if (st.act === "listening") {
    const s = listeningSetForDay(st.day);
    const r = scoreListening(s, st.ans);
    saved = await complete(userId, st.day, "listening", seconds, { score: r.percent, details: { set_id: s.id, correct: r.correct, total: r.total, answers: r.detail, via: "telegram" } });
    await saveMistakes(db(), userId, listeningMistakes(s, st.ans));
  } else {
    const words = wordsForDay(st.day);
    await db().from("user_vocabulary").upsert(
      words.map((w) => ({ user_id: userId, word_id: w.id, status: st.ans[w.id] === qs.find((q) => q.id === w.id)?.correct ? "learned" : "difficult", updated_at: new Date().toISOString() })),
      { onConflict: "user_id,word_id" },
    );
    saved = await complete(userId, st.day, "vocabulary", seconds, { details: { word_ids: words.map((w) => w.id), via: "telegram" } });
  }
  await setState(chat, {});
  await send(
    chat,
    `<b>${correct} of ${qs.length} correct (${percent}%)</b> – practice score, not an official IELTS result.\n${saved ? "✅ Recorded for today." : "This activity was already recorded for today, so this run was extra practice."}` +
      (wrong.length ? `\n\n<b>Review</b>\n${wrong.join("\n\n")}` : "\n\nPerfect.") +
      (activity === "vocabulary" ? "\n\nWords you missed are marked difficult for review." : ""),
    [[{ text: "Back to today", callback_data: "go:today" }]],
  );
}

async function handleAnswer(chat: number, userId: string, msg: Callback, qi: number, k: number) {
  const st = await getState(chat);
  if (st.act !== "reading" && st.act !== "listening" && st.act !== "vocab") return answerCallback(msg.id, "That quiz is finished. Use /today.");
  if (st.qi !== qi) return answerCallback(msg.id, "Already answered.");
  const qs = st.act === "reading" ? readingQuiz(st.day).qs : st.act === "listening" ? listeningQuiz(st.day).qs : vocabQuiz(st.day).qs;
  const q = qs[qi];
  if (!q || !Number.isInteger(k) || k < 0 || k >= q.options.length) return answerCallback(msg.id);
  const ans = { ...st.ans, [q.id]: String(k) };
  await answerCallback(msg.id);
  if (msg.message) await clearButtons(msg.message.chat.id, msg.message.message_id);
  const next: QuizState = { ...st, qi: qi + 1, ans };
  if (qi + 1 >= qs.length) return finishQuiz(chat, userId, next, qs);
  await setState(chat, next);
  const r = renderQuestion(qs[qi + 1], qi + 1, qs.length);
  await send(chat, r.html, r.kb);
}

async function submitWriting(chat: number, userId: string, st: TextState, text: string) {
  const task = taskForDay(st.day);
  const p = promptForDay(st.day, task);
  const words = countWords(text);
  if (words < p.minWords) {
    return send(chat, `That is ${words} words; the minimum is ${p.minWords}. Add more and send the whole answer again as one message.`);
  }
  const seconds = (Date.now() - st.t0) / 1000;
  const now = new Date().toISOString();
  const { data: sub } = await db()
    .from("writing_submissions")
    .insert({ user_id: userId, day_number: st.day, task_type: task, prompt: p.prompt, prompt_source: p.source, prompt_id: p.id, body: text.slice(0, 20000), word_count: words, time_spent_seconds: Math.min(Math.round(seconds), 4 * 3600), status: "submitted", submitted_at: now })
    .select("id")
    .single();
  const saved = await complete(userId, st.day, "writing", seconds);
  await setState(chat, {});

  const fb = writingFeedback(text, task, p.minWords);
  const checks = fb.checks.map((c) => `${c.status === "met" ? "✅" : "⚠️"} ${esc(c.label)} – ${esc(c.detail)}`).join("\n");
  await send(chat, `<b>Submitted (${words} words).</b> ${saved ? "✅ Recorded for today." : "Already recorded earlier; saved as extra practice."}\n\n<b>Automated checklist</b> (not an IELTS band)\n${checks}`);

  const blocked = await aiAllowed(userId);
  if (blocked) return send(chat, `AI feedback: ${esc(blocked)}`, [[{ text: "Back to today", callback_data: "go:today" }]]);
  await send(chat, "Getting AI feedback… (up to a minute)");
  try {
    const { system, input } = writingPrompt(task, p.prompt, text.slice(0, 12000), p.minWords);
    const { value, model } = await generateJson({ system, input, schema: WRITING_SCHEMA, maxOutputTokens: 3000 });
    const f = validateWriting(value);
    if (!f) return send(chat, "The AI answer was incomplete. Open the website to try again.");
    await db().from("ai_feedback").insert({ user_id: userId, kind: "writing", day_number: st.day, ref_id: sub?.id ?? null, model, output: { ...(value as Record<string, unknown>), band_low: f.bandLow, band_high: f.bandHigh } });
    await saveMistakes(db(), userId, writingMistakes(f.corrections));
    await send(
      chat,
      `<b>AI feedback</b> – estimated range <b>${f.bandLow}–${f.bandHigh}</b>. Automated estimate, not an official IELTS result.\n\n${esc(f.summary)}\n\n<b>Strengths</b>\n${f.strengths.map((s) => "• " + esc(s)).join("\n")}\n\n<b>To improve</b>\n${f.improvements.map((s) => "• " + esc(s)).join("\n")}` +
        (f.corrections.length ? `\n\n<b>Corrections</b>\n${f.corrections.slice(0, 5).map((c) => `“${esc(c.original)}” → “${esc(c.suggestion)}” (${esc(c.reason)})`).join("\n")}` : ""),
      [[{ text: "Back to today", callback_data: "go:today" }]],
    );
  } catch (e) {
    await send(chat, e instanceof AiError ? esc(e.message) : "AI feedback failed. Try again on the website.");
  }
}

async function speakingNotes(chat: number, userId: string, st: TextState, text: string) {
  const notes = text.trim().slice(0, SPEAKING_MAX_CHARS);
  if (countWords(notes) < SPEAKING_MIN_WORDS) {
    return send(chat, `Write at least ${SPEAKING_MIN_WORDS} words of what you said, or tap Done on the card above.`);
  }
  const blocked = await aiAllowed(userId);
  if (blocked) return send(chat, esc(blocked));
  await send(chat, "Getting AI comments…");
  try {
    const cue = cueForDay(st.day);
    const { system, input } = speakingPrompt(cue.topic, cue.points, notes);
    const { value, model } = await generateJson({ system, input, schema: SPEAKING_SCHEMA, maxOutputTokens: 2000 });
    const f = validateSpeaking(value);
    if (!f) return send(chat, "The AI answer was incomplete. Please try again.");
    await db().from("ai_feedback").insert({ user_id: userId, kind: "speaking", day_number: st.day, ref_id: cue.id.slice(0, 64), model, output: value as Record<string, unknown> });
    await send(
      chat,
      `<b>Speaking comments</b> (from your typed notes; pronunciation can't be judged)\n\n${esc(f.summary)}\n\n${f.criteria.map((c) => `<b>${esc(c.name)}</b>: ${esc(c.comment)}`).join("\n")}\n\n<b>Useful language</b>\n${f.usefulLanguage.map((s) => "• " + esc(s)).join("\n")}\n\nTap Done when your 45 minutes are finished.`,
      [[{ text: "Done (self-report)", callback_data: "spk:done" }]],
    );
  } catch (e) {
    await send(chat, e instanceof AiError ? esc(e.message) : "AI feedback failed. Please try again.");
  }
}

// ---------- speaking mock (Parts 1, 2, 3 in sequence) ----------
const FILLERS = /\b(um+|uh+|er+|erm|you know|i mean|like)\b/gi;

function smockPrompt(t: SMockTurn, i: number, total: number, cue?: { topic: string; points: string[] }): string {
  if (t.part === 2 && cue) {
    return `<b>Part 2 · turn ${i + 1} of ${total}</b>\nYou will have 1 minute to prepare, then speak for about 2 minutes.\n\n<b>Describe ${esc(cue.topic)}</b>\nYou should say:\n${cue.points.map((p) => "• " + esc(p)).join("\n")}\n\nTake your minute with a pen and paper, then send a <b>voice note</b> (about 2 minutes).`;
  }
  return `<b>Part ${t.part} · turn ${i + 1} of ${total}</b>\n${esc(t.question)}\n\nSend a <b>voice note</b> ${t.part === 1 ? "(10–20 seconds)" : "(30–60 seconds)"}.`;
}

async function startSpeakingMock(chat: number, userId: string) {
  const day = await dayFor(userId);
  if (!day) return send(chat, `Set your programme start date on the website first: ${siteUrl()}/profile`);
  const blocked = await aiAllowed(userId);
  if (blocked) return send(chat, `${esc(blocked)} The speaking mock needs about 8 AI requests.`);
  const cue = cueForDay(day);
  const p1 = part1ForDay(day);
  const turns: SMockTurn[] = [
    ...p1.questions.slice(0, 3).map((q) => ({ part: 1 as const, question: q })),
    { part: 2 as const, question: `Describe ${cue.topic}` },
    ...cue.part3.slice(0, 3).map((q) => ({ part: 3 as const, question: q })),
  ];
  await setState(chat, { act: "smock", day, i: 0, turns, ans: [], t0: Date.now() });
  await send(
    chat,
    `<b>Speaking mock test</b> (about 12 minutes)\nI will ask you 7 questions like the real test: 3 in Part 1, a long turn in Part 2, 3 in Part 3. Answer each with a voice note, in a quiet place, as if I were the examiner. Do not stop to correct yourself. At the end you get one combined report. Send /cancel to stop.`,
  );
  await send(chat, smockPrompt(turns[0], 0, turns.length));
}

async function smockAnswer(chat: number, userId: string, st: SMockState, input: { text?: string; voice?: NonNullable<Msg["voice"]> }) {
  const turn = st.turns[st.i];
  let text = (input.text ?? "").trim();
  let secs = 0;
  if (input.voice) {
    if ((input.voice.duration ?? 0) > 240) return send(chat, "That one is over 4 minutes. Please send a shorter answer.");
    const file = await getFileBytes(input.voice.file_id, 5 * 1024 * 1024);
    if (!file) return send(chat, "I could not download that voice note. Please send it again.");
    try {
      text = await transcribeAudio(file.bytes, file.mime);
    } catch (e) {
      return send(chat, e instanceof AiError ? esc(e.message) : "I could not transcribe that. Please send it again.");
    }
    secs = input.voice.duration ?? 0;
  }
  const words = countWords(text);
  const minWords = turn.part === 2 ? 60 : 4;
  if (words < minWords) {
    return send(chat, turn.part === 2 ? `That was only about ${words} words. In Part 2 you should speak for about 2 minutes. Try again; use the cue card points to keep going.` : "I did not catch enough of that. Please answer again.");
  }
  const ans = [...st.ans, { part: turn.part, question: turn.question, text, secs }];
  const next = st.i + 1;
  if (next < st.turns.length) {
    await setState(chat, { ...st, i: next, ans });
    const cue = turn.part !== 2 && st.turns[next].part === 2 ? cueForDay(st.day) : undefined;
    return send(chat, smockPrompt(st.turns[next], next, st.turns.length, cue));
  }
  await setState(chat, {});
  return finishSpeakingMock(chat, userId, st, ans);
}

async function finishSpeakingMock(chat: number, userId: string, st: SMockState, ans: SMockState["ans"]) {
  const totalWords = ans.reduce((s, a) => s + countWords(a.text), 0);
  const timed = ans.filter((a) => a.secs > 5);
  const wpm = timed.length ? Math.round((timed.reduce((s, a) => s + countWords(a.text), 0) / timed.reduce((s, a) => s + a.secs, 0)) * 60) : null;
  const fillers = ans.reduce((s, a) => s + (a.text.match(FILLERS)?.length ?? 0), 0);
  const long = ans.find((a) => a.part === 2);
  const saved = await complete(userId, st.day, "speaking", (Date.now() - st.t0) / 1000, { details: { via: "telegram", mock: true, words: totalWords } });
  await send(
    chat,
    `<b>Mock finished.</b> ${saved ? "✅ Speaking recorded for today." : "Speaking was already recorded today; this was extra practice."}\n\n<b>Numbers</b>\nTotal words: ${totalWords}${wpm ? ` · pace ${wpm} words/min (natural 120–160)` : ""}\nPart 2 length: ${long ? countWords(long.text) : 0} words (target about 250)\nFillers / hesitations (um, er, like…): ${fillers}\n\nGetting the examiner-style report… (up to a minute)`,
  );
  try {
    const { system, input } = speakingMockPrompt(ans.map((a) => ({ part: a.part, question: a.question, text: a.text })));
    const { value, model } = await generateJson({ system, input, schema: SPEAKING_SCHEMA, maxOutputTokens: 2500 });
    const f = validateSpeaking(value);
    if (!f) return send(chat, "The AI report was incomplete. Your answers were recorded; try /speakmock again later.");
    await db().from("ai_feedback").insert({ user_id: userId, kind: "speaking", day_number: st.day, ref_id: `smock-${st.day}`.slice(0, 64), model, output: value as Record<string, unknown> });
    await send(
      chat,
      `<b>Speaking mock report</b> (from transcripts; pronunciation can't be judged; no band given)\n\n${esc(f.summary)}\n\n${f.criteria.map((c) => `<b>${esc(c.name)}</b>: ${esc(c.comment)}`).join("\n\n")}\n\n<b>Useful language</b>\n${f.usefulLanguage.map((s) => "• " + esc(s)).join("\n")}\n\n<b>Stronger answer outline</b>\n${f.improvedOutline.map((s) => "• " + esc(s)).join("\n")}`,
      [[{ text: "Back to today", callback_data: "go:today" }]],
    );
  } catch (e) {
    await send(chat, e instanceof AiError ? esc(e.message) : "The AI report failed. Your answers were recorded.");
  }
}

/** A voice note: transcribe with Gemini, show the transcript, then give the same AI comments as typed notes. */
async function speakingVoice(chat: number, userId: string, st: TextState, voice: NonNullable<Msg["voice"]>) {
  if ((voice.duration ?? 0) > 240) return send(chat, "That voice note is longer than 4 minutes. Send a shorter one (Part 2 is about 2 minutes).");
  const blocked = await aiAllowed(userId);
  if (blocked) return send(chat, esc(blocked) + " You can still type your answer or tap Done.");
  await send(chat, "Listening… (up to a minute)");
  const file = await getFileBytes(voice.file_id, 5 * 1024 * 1024);
  if (!file) return send(chat, "I could not download that voice note. Please try again.");
  let transcript: string;
  try {
    transcript = await transcribeAudio(file.bytes, file.mime);
  } catch (e) {
    return send(chat, e instanceof AiError ? esc(e.message) : "Transcription failed. Please try again.");
  }
  await send(chat, `<b>What I heard</b>\n<i>${esc(transcript)}</i>\n\nIf this is wrong, the recording quality may be the issue: speech that I mishear is often speech an examiner would mishear too.`);
  const minutes = Math.max(1, Math.round((voice.duration ?? 60) / 60));
  const words = countWords(transcript);
  const wpm = voice.duration && voice.duration > 5 ? Math.round((words / voice.duration) * 60) : null;
  if (wpm) await send(chat, `Speed: about ${wpm} words per minute over ${minutes} min (natural pace is roughly 120–160).`);
  return speakingNotes(chat, userId, st, transcript);
}

/** Spaced review of past mistakes: one card at a time. */
async function nextReview(chat: number, userId: string) {
  const nowIso = new Date().toISOString();
  const { data, count } = await db()
    .from("mistakes")
    .select("id, prompt", { count: "exact" })
    .eq("user_id", userId)
    .eq("mastered", false)
    .lte("due_at", nowIso)
    .order("due_at")
    .limit(1);
  const item = data?.[0];
  if (!item) return send(chat, "🎉 Nothing due for review. New mistakes from reading and listening appear here automatically.", [[{ text: "Back to today", callback_data: "go:today" }]]);
  await send(chat, `<b>Review</b> (${count ?? 1} due)\n\n${esc(item.prompt)}\n\nThink of the answer first.`, [[{ text: "Show answer", callback_data: `rv:show:${item.id}` }]]);
}

async function showProgress(chat: number, userId: string) {
  const { data } = await db().from("activity_completions").select("activity, day_number, status").eq("user_id", userId).eq("status", "completed");
  const rows = data ?? [];
  const days = new Set(rows.map((r) => r.day_number));
  const by = (a: string) => rows.filter((r) => r.activity === a).length;
  await send(chat, `<b>Your progress</b>\nDays with activity: ${days.size}\nReading ${by("reading")} · Listening ${by("listening")} · Writing ${by("writing")} · Speaking ${by("speaking")} · Vocabulary ${by("vocabulary")}\n\nFull charts: ${siteUrl()}/progress`);
}

// ---------- entry point ----------
export async function handleUpdate(u: Update) {
  if (u.callback_query) return handleCallback(u.callback_query);
  const m = u.message;
  if (!m || m.chat.type !== "private") return; // private chats only
  const chat = m.chat.id;
  const rawText = (m.text ?? "").trim();
  // The menu buttons send their label as plain text; turn it back into a command.
  const text = MENU_MAP[rawText] ?? rawText;

  // linking
  const start = text.match(/^\/start(?:@\w+)?\s+([A-Za-z0-9]{8})$/);
  if (start) return link(chat, start[1].toUpperCase());

  const userId = await linkedUser(chat);
  if (!userId) {
    return send(chat, `Welcome! First connect your account: open ${siteUrl()}/profile, tap “Connect Telegram”, then send me the code like this:\n<code>/start ABCD1234</code>`);
  }

  const cmd = text.startsWith("/") ? text.split(/[\s@]/)[0].toLowerCase() : "";
  if (cmd && (await featureCommand(cmd, text, chat, userId))) return;
  switch (cmd) {
    case "/start":
    case "/help":
      return send(chat, HELP, undefined, { menu: true });
    case "/today":
      return showToday(chat, userId);
    case "/plan":
      return showPlanChoice(chat, userId);
    case "/reading":
      return startQuiz(chat, userId, "reading");
    case "/listening":
      return startQuiz(chat, userId, "listening");
    case "/vocab":
    case "/vocabulary":
      return startQuiz(chat, userId, "vocab");
    case "/writing":
      return startWriting(chat, userId);
    case "/speaking":
      return startSpeaking(chat, userId);
    case "/progress":
      return showProgress(chat, userId);
    case "/review":
      return nextReview(chat, userId);
    case "/week":
      return weeklyReportFor(userId, chat);
    case "/speakmock":
      return startSpeakingMock(chat, userId);
    case "/bob":
      return bobReply(chat, userId, text);
    case "/cancel":
      await setState(chat, {});
      return send(chat, "Cancelled. Use /today to see your plan.");
    case "/reminders": {
      const { data } = await db().from("telegram_links").select("reminders").eq("user_id", userId).maybeSingle();
      const on = !(data?.reminders ?? true);
      await db().from("telegram_links").update({ reminders: on }).eq("user_id", userId);
      return send(chat, on ? "Daily reminder is ON." : "Daily reminder is OFF.");
    }
    case "/unlink":
      await db().from("telegram_links").delete().eq("user_id", userId);
      await setState(chat, {});
      return send(chat, "Disconnected. You can connect again from your profile any time.");
  }
  if (cmd) return send(chat, HELP);

  if (await featureMessage(m, chat, userId)) return;

  const st = await getState(chat);
  if (st.act === "writing" && text) return submitWriting(chat, userId, st, text);
  if (st.act === "speaking" && text) return speakingNotes(chat, userId, st, text);
  if (st.act === "smock" && (text || m.voice)) return smockAnswer(chat, userId, st, { text, voice: m.voice });
  if (m.voice && st.act === "speaking") return speakingVoice(chat, userId, st, m.voice);
  if (m.voice || m.audio) return send(chat, "Start /speaking first, then send your voice note and I will transcribe it and comment on it.");
  // Anything else typed in plain words goes to Bob the Cat.
  return bobReply(chat, userId, text);
}

/** Bob the Cat in Telegram: free text (or /bob <question>) gets an AI answer; counted like the website chat. */
async function bobReply(chat: number, userId: string, raw: string) {
  const q = raw.replace(/^\/bob(@\w+)?\s*/i, "").replace(/\s+/g, " ").trim().slice(0, BOB_MAX_INPUT);
  if (!q) return send(chat, "🐱 Meow! Ask me anything about IELTS or English, for example: <i>/bob what is the difference between fewer and less?</i>\nOr just type your question.");
  if (!aiConfigured()) return send(chat, "Bob is asleep: AI is not switched on for this site yet. Use /today for your plan.");
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const { count, error } = await db().from("ai_feedback").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("kind", "chat").gte("created_at", since);
  if (error) return send(chat, "Bob needs a database update first (owner step). Use /today for your plan.");
  if ((count ?? 0) >= BOB_DAILY_LIMIT) return send(chat, `Bob has answered ${BOB_DAILY_LIMIT} questions today and needs a nap. Try tomorrow, or use /today.`);
  const day = await dayFor(userId);
  // Language preference and a short memory of the conversation (ignored after 6 hours; /forget clears it).
  const { data: pref } = await db().from("telegram_links").select("lang, bob_history, bob_at").eq("user_id", userId).maybeSingle();
  const lang = (pref?.lang === "uz" || pref?.lang === "ru" ? pref.lang : "en") as BobLang;
  const fresh = pref?.bob_at && Date.now() - new Date(pref.bob_at).getTime() < 6 * 3600 * 1000;
  const history = fresh ? cleanHistory(pref?.bob_history) : [];
  try {
    const { value, model } = await generateJson({ system: bobSystem({ day, focus: day ? focusForDay(day) : null, lang }), input: bobInput(history, q), schema: BOB_SCHEMA, maxOutputTokens: 700 });
    const reply = validateBob(value);
    if (!reply) return send(chat, "Bob mumbled something unreadable. Please ask again.");
    await db().from("ai_feedback").insert({ user_id: userId, kind: "chat", day_number: day ?? 1, ref_id: "bob", model, output: {} });
    const next = [...history, { role: "user" as const, text: q }, { role: "bob" as const, text: reply.slice(0, 600) }].slice(-6);
    await db().from("telegram_links").update({ bob_history: next, bob_at: new Date().toISOString() }).eq("user_id", userId);
    await send(chat, `🐱 ${esc(reply)}`);
  } catch (e) {
    await send(chat, e instanceof AiError ? esc(e.message) : "Bob tripped over a ball of wool. Please try again.");
  }
}

async function link(chat: number, code: string) {
  const { data: row } = await db().from("telegram_link_codes").select("user_id, expires_at").eq("code", code).maybeSingle();
  if (!row || new Date(row.expires_at).getTime() < Date.now()) {
    return send(chat, "That code is invalid or expired. Create a new one on your profile page.");
  }
  await db().from("telegram_links").delete().eq("chat_id", chat);
  const { error } = await db().from("telegram_links").upsert({ user_id: row.user_id, chat_id: chat, linked_at: new Date().toISOString() }, { onConflict: "user_id" });
  await db().from("telegram_link_codes").delete().eq("code", code);
  if (error) return send(chat, "Could not connect. Please try again.");
  await send(
    chat,
    "✅ <b>Connected!</b> Your progress is shared with the website.\n\n<b>How it works</b>\n• Every day is 1 or 2 hours, you choose with /plan: a spotlight skill (Reading → Listening → Writing, turning daily), speaking, and vocabulary.\n• /today shows your plan with Start buttons.\n• Wrong answers return later in /review. /week gives your weekly report.\n• Try /speakmock when you are ready for a full speaking test by voice notes.\n\nScores here are practice estimates, never official IELTS results.",
    [[{ text: "Today's plan", callback_data: "go:today" }]],
  );
  await send(chat, "Menu buttons are on 👇 (or type /menu any time).", undefined, { menu: true });
}

async function handleCallback(cb: Callback) {
  if (!cb.message || !cb.data) return answerCallback(cb.id);
  const chat = cb.message.chat.id;
  const userId = await linkedUser(chat);
  if (!userId) return answerCallback(cb.id, "Connect your account first.");
  if (await featureCallback(cb, chat, userId)) return;
  const [kind, a, b] = cb.data.split(":");
  if (kind === "a") return handleAnswer(chat, userId, cb, Number(a), Number(b));
  await answerCallback(cb.id);
  if (kind === "hrs" && (a === "1" || a === "2")) return setHours(chat, userId, Number(a) as DailyHours);
  if (kind === "go") {
    if (a === "today") return showToday(chat, userId);
    if (a === "plan") return showPlanChoice(chat, userId);
    if (a === "reading" || a === "listening" || a === "vocab") return startQuiz(chat, userId, a);
    if (a === "writing") return startWriting(chat, userId);
    if (a === "speaking") return startSpeaking(chat, userId);
    if (a === "review") return nextReview(chat, userId);
  }
  if (kind === "rv" && b) {
    if (a === "show") {
      const { data } = await db().from("mistakes").select("correct, explanation").eq("id", b).eq("user_id", userId).maybeSingle();
      if (!data) return send(chat, "That card is gone. Use /review.");
      return send(chat, `Answer: <b>${esc(data.correct)}</b>\n${esc(data.explanation)}`, [[{ text: "Got it", callback_data: `rv:ok:${b}` }, { text: "Again", callback_data: `rv:no:${b}` }]]);
    }
    if (a === "ok" || a === "no") {
      await gradeMistake(db(), userId, b, a === "ok");
      await clearButtons(chat, cb.message.message_id);
      return nextReview(chat, userId);
    }
  }
  if (kind === "spk") {
    const st = await getState(chat);
    if (st.act !== "speaking") return send(chat, "Use /speaking to start the session.");
    const saved = await complete(userId, st.day, "speaking", (Date.now() - st.t0) / 1000, { details: { via: "telegram", self_reported: true } });
    await setState(chat, {});
    return send(chat, saved ? "✅ Speaking recorded for today (self-report)." : "Speaking was already recorded for today.", [[{ text: "Back to today", callback_data: "go:today" }]]);
  }
}

/** Weekly report: minutes, scores per skill, weakest skill, and next-week focus. Sent on Sundays and on /week. */
export async function weeklyReportFor(userId: string, chat: number) {
  const since = new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString();
  const [{ data: rows }, { count: due }, { data: mock }] = await Promise.all([
    db().from("activity_completions").select("activity, day_number, duration_seconds, score_objective, completed_at").eq("user_id", userId).eq("status", "completed").gte("completed_at", since),
    db().from("mistakes").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("mastered", false).lte("due_at", new Date().toISOString()),
    db().from("mock_attempts").select("band_low, band_high").eq("user_id", userId).order("taken_at", { ascending: false }).limit(1),
  ]);
  const list = rows ?? [];
  if (list.length === 0) {
    return send(chat, "📊 <b>Weekly report</b>\nNo completed activities in the last 7 days. One short session (even just speaking) restarts the habit. /today");
  }
  const minutes = Math.round(list.reduce((s, r) => s + (r.duration_seconds ?? 0), 0) / 60);
  const days = new Set(list.map((r) => new Date(r.completed_at as string).toDateString())).size;
  const count = (a: string) => list.filter((r) => r.activity === a).length;
  const avg = (a: string) => {
    const s = list.filter((r) => r.activity === a && r.score_objective !== null).map((r) => Number(r.score_objective));
    return s.length ? Math.round(s.reduce((x, y) => x + y, 0) / s.length) : null;
  };
  const ra = avg("reading");
  const la = avg("listening");
  const scored = [
    ["Reading", ra],
    ["Listening", la],
  ].filter((x): x is [string, number] => x[1] !== null);
  const weakest = scored.length ? scored.sort((a, b) => a[1] - b[1])[0] : null;
  const focus = weakest
    ? `${weakest[0]} (${weakest[1]}% average). Spend the extra 15 minutes on error analysis for it.`
    : count("writing") === 0
      ? "Writing: no essay this week. Do the next writing day in full."
      : "Keep the rhythm. Take a mock test if you have not this fortnight (/mock on the website).";
  await send(
    chat,
    `📊 <b>Weekly report</b>\nActive days: ${days}/7 · About ${minutes} min recorded\n` +
      `Reading ${count("reading")} (${ra ?? "–"}%) · Listening ${count("listening")} (${la ?? "–"}%) · Writing ${count("writing")} · Speaking ${count("speaking")} · Vocabulary ${count("vocabulary")}\n` +
      (mock?.[0] ? `Latest mock estimate: ${mock[0].band_low}–${mock[0].band_high} (reading + listening, not official)\n` : "") +
      `Review cards due now: ${due ?? 0}\n\n<b>Focus next week:</b> ${esc(focus)}`,
    [[{ text: "Review cards", callback_data: "go:review" }]],
  );
}

/** Daily reminder text for one linked user (used by the cron route). */
export async function reminderFor(userId: string, chat: number, evening = false) {
  const progress = await progressFor(userId);
  const day = progress.day;
  if (!day) return;
  const done = await completedSet(userId, day);
  const hoursChosen = await hoursFor(userId);
  const hours: DailyHours = hoursChosen ?? 2;
  const acts = activitiesForDay(day, hours);
  const left = acts.filter((a) => !done.has(a.key));
  if (left.length === 0) return;
  const behind = progress.behind;
  // Evening nudge is only for people who have not started at all or are part-way: keep it short.
  const text = evening
    ? `Evening check: Day ${day} still has ${left.map((a) => a.label).join(", ")} to do (${left.reduce((s, a) => s + a.minutes, 0)} min).${behind > 0 ? ` You are ${behind} day${behind === 1 ? "" : "s"} behind, so this day comes first.` : ""} Even the speaking part alone keeps your streak.`
    : behind > 0
      ? `Welcome back! You are ${behind} day${behind === 1 ? "" : "s"} behind, so finish Day ${day} first (${focusForDay(day)} + speaking + vocabulary, ${hours} hour${hours === 1 ? "" : "s"}). The next missed day opens as soon as it is done. ${left.length} activities left.`
      : `Good morning! Day ${day}: ${focusForDay(day)} + speaking + vocabulary (${hours} hour${hours === 1 ? "" : "s"}). ${left.length} activities left today.${hoursChosen === null ? " How long can you study each day? Choose with /plan." : ""}`;
  await send(chat, text, [[{ text: "Open today's plan", callback_data: "go:today" }]]);
}
