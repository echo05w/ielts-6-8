/**
 * Extra Telegram bot features: menu, Bob's language, flashcards, Quick 5, study timer, say-a-word, handwriting photos.
 * Runs with the service-role client, so every query filters by the linked user_id itself.
 */
import { createAdminClient } from "@/lib/supabase/admin";
import { answerCallback, clearButtons, esc, getFileBytes, send } from "@/lib/telegram/api";
import { VOCABULARY, type VocabItem } from "@/lib/vocabulary-items";
import { AiError, aiConfigured, generateJson } from "@/lib/ai/gemini";
import { readHandwriting, transcribeAudio } from "@/lib/ai/transcribe";
import { BOB_DAILY_LIMIT } from "@/lib/ai/bob";
import { WRITING_SCHEMA, validateWriting, writingPrompt } from "@/lib/ai/feedback";
import { saveMistakes, writingMistakes } from "@/lib/mistakes";

type Msg = {
  chat: { id: number };
  text?: string;
  voice?: { file_id: string; duration?: number };
  photo?: { file_id: string; file_size?: number }[];
};
type Cb = { id: string; data?: string; message?: { message_id: number; chat: { id: number } } };
type St = Record<string, unknown> & { act?: string };

const db = () => createAdminClient();

async function getSt(chat: number): Promise<St> {
  const { data } = await db().from("telegram_state").select("state").eq("chat_id", chat).maybeSingle();
  return (data?.state as St) ?? {};
}
async function setSt(chat: number, state: St) {
  await db().from("telegram_state").upsert({ chat_id: chat, state, updated_at: new Date().toISOString() });
}

/** Shared AI budget with Bob: every AI-using action in the bot counts as one "chat" request per 24 hours. */
async function budget(userId: string): Promise<string | null> {
  if (!aiConfigured()) return "AI is not switched on for this site yet.";
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const { count, error } = await db().from("ai_feedback").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("kind", "chat").gte("created_at", since);
  if (error) return "AI needs a database update first (owner step).";
  if ((count ?? 0) >= BOB_DAILY_LIMIT) return `You have used today's ${BOB_DAILY_LIMIT} Bob/AI requests. Try again tomorrow.`;
  return null;
}
async function spend(userId: string, ref: string) {
  await db().from("ai_feedback").insert({ user_id: userId, kind: "chat", day_number: 1, ref_id: ref, model: "gemini", output: {} });
}

const shuffle = <T,>(a: T[]): T[] => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};
const LETTERS = ["A", "B", "C", "D"];
/** Uzbekistan time (UTC+5), used for streak days and timer clock times. */
const tashkent = (ms = Date.now()) => new Date(ms + 5 * 3600 * 1000);

// ---------------------------------------------------------------- menu, language, memory
async function sendMenu(chat: number) {
  await send(chat, "Menu is on. Tap a button below, or just type a question for Bob. 🐱", undefined, { menu: true });
}

async function setLang(chat: number, userId: string, arg: string) {
  const a = arg.trim().toLowerCase();
  const map: Record<string, "en" | "uz" | "ru"> = { en: "en", english: "en", uz: "uz", uzbek: "uz", o: "uz", ru: "ru", russian: "ru", "рус": "ru", "русский": "ru" };
  const lang = map[a];
  if (!lang) {
    return send(chat, "Choose Bob's explanation language:\n/lang en – English\n/lang uz – O'zbekcha (explanations in Uzbek, examples stay English)\n/lang ru – Русский (объяснения по-русски, примеры по-английски)");
  }
  await db().from("telegram_links").update({ lang }).eq("user_id", userId);
  await send(chat, lang === "uz" ? "Xo'p! Endi Bob tushuntirishlarni o'zbek tilida beradi 🇺🇿 (inglizcha misollar inglizcha qoladi)." : lang === "ru" ? "Хорошо! Теперь Боб объясняет по-русски 🇷🇺 (английские примеры остаются на английском)." : "Done. Bob explains in English again.");
}

async function forget(chat: number, userId: string) {
  await db().from("telegram_links").update({ bob_history: [], bob_at: null }).eq("user_id", userId);
  await send(chat, "🐱 Memory cleared. I have forgotten our chat.");
}

// ---------------------------------------------------------------- flashcards
const wordById = (id: string): VocabItem | undefined => VOCABULARY.find((w) => w.id === id);

async function startCards(chat: number, userId: string) {
  const { data } = await db().from("user_vocabulary").select("word_id, status").eq("user_id", userId);
  const status = new Map((data ?? []).map((r) => [r.word_id as string, r.status as string]));
  const difficult = VOCABULARY.filter((w) => status.get(w.id) === "difficult").slice(0, 6);
  const unseen = shuffle(VOCABULARY.filter((w) => !status.has(w.id))).slice(0, 10 - difficult.length);
  let queue = [...difficult, ...unseen];
  if (queue.length < 5) queue = [...queue, ...shuffle(VOCABULARY.filter((w) => status.get(w.id) === "learned")).slice(0, 10 - queue.length)];
  if (queue.length === 0) return send(chat, "No words to practise yet.");
  await setSt(chat, { act: "cards", q: queue.map((w) => w.id), i: 0, ok: 0, no: 0 });
  await send(chat, `🃏 <b>Flashcards</b> · ${queue.length} words${difficult.length ? ` (${difficult.length} difficult ones first)` : ""}. Look at the word, think of its meaning, then tap.`);
  await showCard(chat, { q: queue.map((w) => w.id), i: 0 });
}

async function showCard(chat: number, st: { q: string[]; i: number }) {
  const w = wordById(st.q[st.i]);
  if (!w) return;
  await send(chat, `<b>${esc(w.word)}</b> (${esc(w.partOfSpeech)})\nCard ${st.i + 1} of ${st.q.length}`, [[{ text: "Show meaning", callback_data: "cd:show" }]]);
}

async function cardsCallback(chat: number, userId: string, cb: Cb, action: string) {
  const st = await getSt(chat);
  if (st.act !== "cards") return send(chat, "That card session has ended. Use /cards to start again.");
  const q = st.q as string[];
  const i = st.i as number;
  const w = wordById(q[i]);
  if (!w) return;
  if (action === "show") {
    return send(chat, `${esc(w.definition)}\n<i>${esc(w.example)}</i>\nCollocations: ${esc(w.collocations.join(" · "))}`, [
      [{ text: "✅ Know it", callback_data: "cd:ok" }, { text: "🔁 Again", callback_data: "cd:no" }],
    ]);
  }
  if (action !== "ok" && action !== "no") return;
  if (cb.message) await clearButtons(cb.message.chat.id, cb.message.message_id);
  const ok = action === "ok";
  await db().from("user_vocabulary").upsert({ user_id: userId, word_id: w.id, status: ok ? "learned" : "difficult", updated_at: new Date().toISOString() }, { onConflict: "user_id,word_id" });
  const next = { ...st, i: i + 1, ok: (st.ok as number) + (ok ? 1 : 0), no: (st.no as number) + (ok ? 0 : 1) };
  if (next.i >= q.length) {
    await setSt(chat, {});
    return send(chat, `🃏 <b>Done!</b> You knew ${next.ok} of ${q.length}. ${next.no ? `${next.no} word${next.no === 1 ? "" : "s"} marked difficult: they come first next time.` : "All of them. Brilliant!"}`, [[{ text: "Another round", callback_data: "go:cards" }]]);
  }
  await setSt(chat, next);
  await showCard(chat, { q, i: next.i });
}

// ---------------------------------------------------------------- Quick 5
type QQ = { text: string; options: string[]; correct: number; explain: string };

function makeQuick(): QQ[] {
  const pool = shuffle(VOCABULARY).slice(0, 5);
  return pool.map((w, n) => {
    const others = shuffle(VOCABULARY.filter((v) => v.id !== w.id && v.partOfSpeech === w.partOfSpeech));
    const distractors = (others.length >= 3 ? others : shuffle(VOCABULARY.filter((v) => v.id !== w.id))).slice(0, 3).map((v) => v.word);
    const opts = shuffle([w.word, ...distractors]);
    const re = new RegExp(`\\b${w.word.replace(/[^a-z]/gi, "")}\\w*`, "i");
    const cloze = n >= 3 && re.test(w.example);
    return {
      text: cloze ? `Complete the sentence:\n“${w.example.replace(re, "_____")}”` : `Which word means: “${w.definition}”?`,
      options: opts,
      correct: opts.indexOf(w.word),
      explain: `${w.word}: ${w.definition}. “${w.example}”`,
    };
  });
}

function renderQuick(q: QQ, i: number, total: number) {
  return {
    html: `<b>Quick 5 · ${i + 1} of ${total}</b>\n${esc(q.text)}\n\n${q.options.map((o, k) => `${LETTERS[k]}. ${esc(o)}`).join("\n")}`,
    kb: [q.options.map((_, k) => ({ text: LETTERS[k], callback_data: `qk:${i}:${k}` }))],
  };
}

async function startQuick(chat: number, userId: string) {
  const { data } = await db().from("telegram_links").select("quick_streak, quick_last").eq("user_id", userId).maybeSingle();
  const today = tashkent().toISOString().slice(0, 10);
  const streak = data?.quick_last === today ? data.quick_streak : data?.quick_last === tashkent(Date.now() - 86400000).toISOString().slice(0, 10) ? data.quick_streak : 0;
  const qs = makeQuick();
  await setSt(chat, { act: "quick", qs, qi: 0, ok: 0, t0: Date.now() });
  await send(chat, `⚡ <b>Quick 5</b>: five vocabulary questions, about 3 minutes.${streak ? ` Current streak: 🔥 ${streak} day${streak === 1 ? "" : "s"}.` : ""}`);
  const r = renderQuick(qs[0], 0, qs.length);
  await send(chat, r.html, r.kb);
}

async function quickCallback(chat: number, userId: string, cb: Cb, qi: number, k: number) {
  const st = await getSt(chat);
  if (st.act !== "quick") return answerCallback(cb.id, "That quiz is finished. Use /quick.");
  const qs = st.qs as QQ[];
  if ((st.qi as number) !== qi) return answerCallback(cb.id, "Already answered.");
  const q = qs[qi];
  if (!q || k < 0 || k >= q.options.length) return answerCallback(cb.id);
  await answerCallback(cb.id);
  if (cb.message) await clearButtons(cb.message.chat.id, cb.message.message_id);
  const right = k === q.correct;
  await send(chat, right ? `✅ Correct. ${esc(q.explain)}` : `❌ It was <b>${esc(q.options[q.correct])}</b>. ${esc(q.explain)}`);
  const ok = (st.ok as number) + (right ? 1 : 0);
  if (qi + 1 >= qs.length) {
    await setSt(chat, {});
    // Streak: one point per day with a finished Quick 5.
    const { data } = await db().from("telegram_links").select("quick_streak, quick_last").eq("user_id", userId).maybeSingle();
    const today = tashkent().toISOString().slice(0, 10);
    const yesterday = tashkent(Date.now() - 86400000).toISOString().slice(0, 10);
    let streak = data?.quick_streak ?? 0;
    if (data?.quick_last !== today) {
      streak = data?.quick_last === yesterday ? streak + 1 : 1;
      await db().from("telegram_links").update({ quick_streak: streak, quick_last: today }).eq("user_id", userId);
    }
    return send(chat, `⚡ <b>${ok} of ${qs.length}</b> correct. 🔥 Streak: ${streak} day${streak === 1 ? "" : "s"}.`, [[{ text: "Again", callback_data: "go:quick" }, { text: "Today's plan", callback_data: "go:today" }]]);
  }
  await setSt(chat, { ...st, qi: qi + 1, ok });
  const r = renderQuick(qs[qi + 1], qi + 1, qs.length);
  await send(chat, r.html, r.kb);
}

// ---------------------------------------------------------------- study timer
async function startTimer(chat: number, userId: string, minutes: number) {
  const m = Math.min(120, Math.max(5, Math.round(minutes)));
  await db().from("telegram_timers").update({ cancelled: true }).eq("user_id", userId).eq("notified", false).eq("cancelled", false);
  const ends = new Date(Date.now() + m * 60000);
  await db().from("telegram_timers").insert({ user_id: userId, chat_id: chat, minutes: m, ends_at: ends.toISOString() });
  await send(chat, `⏱ <b>Focus timer: ${m} minutes.</b> Phone away, one task. I'll message you at ${tashkent(ends.getTime()).toISOString().slice(11, 16)} (Tashkent time).`, [[{ text: "Cancel timer", callback_data: "tm:cancel" }]]);
}

async function timerCommand(chat: number, userId: string, arg: string) {
  const n = parseInt(arg, 10);
  if (Number.isFinite(n)) return startTimer(chat, userId, n);
  const { data } = await db().from("telegram_timers").select("ends_at, minutes").eq("user_id", userId).eq("notified", false).eq("cancelled", false).order("started_at", { ascending: false }).limit(1);
  const t = data?.[0];
  if (t) {
    const left = Math.max(0, Math.ceil((new Date(t.ends_at).getTime() - Date.now()) / 60000));
    return send(chat, `⏱ Timer running: about ${left} minute${left === 1 ? "" : "s"} left.`, [[{ text: "Cancel timer", callback_data: "tm:cancel" }]]);
  }
  await send(chat, "⏱ How long should you focus?", [[
    { text: "15 min", callback_data: "tm:again:15" },
    { text: "25 min", callback_data: "tm:again:25" },
    { text: "45 min", callback_data: "tm:again:45" },
  ]]);
}

async function timerCallback(chat: number, userId: string, action: string, arg: string) {
  if (action === "cancel") {
    await db().from("telegram_timers").update({ cancelled: true }).eq("user_id", userId).eq("notified", false).eq("cancelled", false);
    return send(chat, "Timer cancelled.");
  }
  if (action === "again") return startTimer(chat, userId, parseInt(arg, 10) || 25);
}

// ---------------------------------------------------------------- say a word
const words = (s: string) => s.toLowerCase().replace(/[^a-z' ]/g, " ").split(/\s+/).filter(Boolean);

/** Marks which target words appear (in order) in what was heard, using a longest-common-subsequence match. */
function compare(target: string[], heard: string[]) {
  const n = target.length;
  const m = heard.length;
  const dp = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = target[i] === heard[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const ok = new Array<boolean>(n).fill(false);
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (target[i] === heard[j]) {
      ok[i] = true;
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  return ok;
}

function pickSentence(): string {
  const ok = VOCABULARY.filter((w) => w.example.split(/\s+/).length <= 14);
  return (ok.length ? ok : VOCABULARY)[Math.floor(Math.random() * (ok.length || VOCABULARY.length))].example;
}

async function startSay(chat: number, custom?: string) {
  const target = (custom && words(custom).length >= 1 ? custom.trim() : pickSentence()).slice(0, 220);
  await setSt(chat, { act: "say", target });
  await send(chat, `🎤 <b>Say it clearly</b> (send a voice note):\n\n<b>${esc(target)}</b>\n\nTip: you can also type your own word or sentence and I will use that instead.`, [[{ text: "Another sentence", callback_data: "sy:next" }]]);
}

async function sayVoice(chat: number, userId: string, st: St, voice: NonNullable<Msg["voice"]>) {
  if ((voice.duration ?? 0) > 60) return send(chat, "That is over a minute. Send a short voice note of just the sentence.");
  const blocked = await budget(userId);
  if (blocked) return send(chat, esc(blocked));
  await send(chat, "Listening…");
  const file = await getFileBytes(voice.file_id, 3 * 1024 * 1024);
  if (!file) return send(chat, "I could not download that voice note. Please send it again.");
  let heardText: string;
  try {
    heardText = await transcribeAudio(file.bytes, file.mime);
  } catch (e) {
    return send(chat, e instanceof AiError ? esc(e.message) : "Transcription failed. Please try again.");
  }
  await spend(userId, "say");
  const target = String(st.target ?? "");
  const t = words(target);
  const h = words(heardText);
  const okMask = compare(t, h);
  const hit = okMask.filter(Boolean).length;
  const pct = t.length ? Math.round((hit / t.length) * 100) : 0;
  const shown = target
    .split(/\s+/)
    .map((raw) => {
      const w = words(raw)[0];
      const idx = t.indexOf(w ?? "");
      return w === undefined ? esc(raw) : okMask[idx === -1 ? 0 : idx] ? `✅${esc(raw)}` : `❌${esc(raw)}`;
    })
    .join(" ");
  await send(
    chat,
    `<b>I heard:</b> <i>${esc(heardText)}</i>\n\n${shown}\n\n<b>${pct}%</b> of the words matched. ` +
      (pct === 100 ? "Perfect! 🎉" : pct >= 70 ? "Nearly there. Say the ❌ words slowly, then the whole sentence." : "Try once more, slower, and open your mouth a little more on the ❌ words.") +
      "\n\n<i>I hear what a speech service hears; if it misunderstands you, a listener might too. This checks words, not accent.</i>",
    [[{ text: "Try again", callback_data: "sy:again" }, { text: "Next sentence", callback_data: "sy:next" }]],
  );
}

// ---------------------------------------------------------------- handwriting photo
async function handlePhoto(chat: number, userId: string, photos: NonNullable<Msg["photo"]>) {
  const best = photos[photos.length - 1];
  const blocked = await budget(userId);
  if (blocked) return send(chat, esc(blocked));
  await send(chat, "📷 Reading your handwriting… (up to a minute)");
  const file = await getFileBytes(best.file_id, 6 * 1024 * 1024);
  if (!file) return send(chat, "That photo is too large or could not be downloaded. Try again with a smaller picture.");
  let text: string;
  try {
    text = await readHandwriting(file.bytes, "image/jpeg");
  } catch (e) {
    return send(chat, e instanceof AiError ? esc(e.message) : "I could not read that photo. Please try again.");
  }
  await spend(userId, "ocr");
  await setSt(chat, { act: "ocr", text });
  await send(chat, `📷 <b>I read this:</b>\n\n<i>${esc(text)}</i>\n\nIf something is wrong, send the corrected text as a normal message and I will use that instead.`, [
    [{ text: "Get writing feedback", callback_data: "oc:fb" }, { text: "Discard", callback_data: "oc:no" }],
  ]);
}

async function ocrFeedback(chat: number, userId: string) {
  const st = await getSt(chat);
  const text = typeof st.text === "string" ? st.text : "";
  if (st.act !== "ocr" || !text) return send(chat, "Send a photo of your writing first.");
  return writingFeedbackFor(chat, userId, text);
}

async function writingFeedbackFor(chat: number, userId: string, text: string) {
  const blocked = await budget(userId);
  if (blocked) return send(chat, esc(blocked));
  await send(chat, "Getting feedback… (up to a minute)");
  try {
    const { system, input } = writingPrompt("task2", "Free writing: there is no set question, so judge the quality of the language and structure only.", text.slice(0, 12000), 150);
    const { value } = await generateJson({ system, input, schema: WRITING_SCHEMA, maxOutputTokens: 3000 });
    const f = validateWriting(value);
    if (!f) return send(chat, "The AI answer was incomplete. Please try again.");
    await spend(userId, "ocr-feedback");
    await saveMistakes(db(), userId, writingMistakes(f.corrections));
    await setSt(chat, {});
    await send(
      chat,
      `<b>Feedback</b> – estimated range <b>${f.bandLow}–${f.bandHigh}</b> (automated estimate, not an official result)\n\n${esc(f.summary)}\n\n<b>Strengths</b>\n${f.strengths.map((s) => "• " + esc(s)).join("\n")}\n\n<b>To improve</b>\n${f.improvements.map((s) => "• " + esc(s)).join("\n")}` +
        (f.corrections.length ? `\n\n<b>Corrections</b> (also added to /review)\n${f.corrections.slice(0, 5).map((c) => `“${esc(c.original)}” → “${esc(c.suggestion)}” (${esc(c.reason)})`).join("\n")}` : ""),
    );
  } catch (e) {
    await send(chat, e instanceof AiError ? esc(e.message) : "Feedback failed. Please try again.");
  }
}

// ---------------------------------------------------------------- entry points used by bot.ts
export async function featureCommand(cmd: string, text: string, chat: number, userId: string): Promise<boolean> {
  const arg = text.replace(/^\/\w+(@\w+)?\s*/, "");
  switch (cmd) {
    case "/menu":
      await sendMenu(chat);
      return true;
    case "/lang":
      await setLang(chat, userId, arg);
      return true;
    case "/forget":
      await forget(chat, userId);
      return true;
    case "/cards":
      await startCards(chat, userId);
      return true;
    case "/quick":
      await startQuick(chat, userId);
      return true;
    case "/timer":
      await timerCommand(chat, userId, arg);
      return true;
    case "/say":
      await startSay(chat, arg);
      return true;
  }
  return false;
}

/** Plain messages that belong to a feature (photo, or a say-a-word session). Returns true if handled. */
export async function featureMessage(m: Msg, chat: number, userId: string): Promise<boolean> {
  if (m.photo && m.photo.length > 0) {
    await handlePhoto(chat, userId, m.photo);
    return true;
  }
  const st = await getSt(chat);
  if (st.act === "say") {
    if (m.voice) {
      await sayVoice(chat, userId, st, m.voice);
      return true;
    }
    const t = (m.text ?? "").trim();
    if (t && !t.startsWith("/")) {
      await startSay(chat, t);
      return true;
    }
  }
  if (st.act === "ocr" && m.text && !m.text.startsWith("/") && words(m.text).length >= 15) {
    // The learner corrected the text by hand: use theirs.
    await writingFeedbackFor(chat, userId, m.text.trim());
    return true;
  }
  return false;
}

export async function featureCallback(cb: Cb, chat: number, userId: string): Promise<boolean> {
  const [kind, a, b] = (cb.data ?? "").split(":");
  if (kind === "cd") {
    await answerCallback(cb.id);
    await cardsCallback(chat, userId, cb, a);
    return true;
  }
  if (kind === "qk") {
    await quickCallback(chat, userId, cb, Number(a), Number(b));
    return true;
  }
  if (kind === "tm") {
    await answerCallback(cb.id);
    await timerCallback(chat, userId, a, b ?? "");
    return true;
  }
  if (kind === "sy") {
    await answerCallback(cb.id);
    if (a === "next") await startSay(chat);
    else if (a === "again") {
      const st = await getSt(chat);
      await startSay(chat, typeof st.target === "string" ? st.target : undefined);
    }
    return true;
  }
  if (kind === "oc") {
    await answerCallback(cb.id);
    if (a === "fb") await ocrFeedback(chat, userId);
    else {
      await setSt(chat, {});
      await send(chat, "Discarded.");
    }
    return true;
  }
  if (kind === "go" && (a === "cards" || a === "quick")) {
    await answerCallback(cb.id);
    if (a === "cards") await startCards(chat, userId);
    else await startQuick(chat, userId);
    return true;
  }
  return false;
}
