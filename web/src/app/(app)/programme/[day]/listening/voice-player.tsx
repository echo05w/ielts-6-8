"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

/**
 * Multi-speaker player for a listening script, using the device's own text-to-speech voices.
 * Each speaker label ("Receptionist:", "Student:") gets its own voice, so it sounds like a real
 * dialogue instead of one robot. Needs no audio files, so it works on every deploy.
 * The recorded MP3 (single synthetic voice) stays available as a fallback.
 */

type Line = { speaker: string; text: string };

const MALE_HINT = /\b(ryan|guy|davis|brian|christopher|eric|george|mark|david|james|daniel|alex|thomas|oliver|fred|roger|steffan|male|ravi|liam|connor|william|jason|tony)\b/i;
const FEMALE_HINT = /\b(sonia|jenny|aria|libby|zira|hazel|susan|emma|olivia|jane|female|samantha|karen|moira|catherine|natasha|clara|mia|ava|michelle|ana|heera)\b/i;

function parse(lines: string[]): Line[] {
  return lines.map((l) => {
    const m = l.match(/^([A-Za-z][A-Za-z ]{0,24}):\s+(.*)$/);
    return m ? { speaker: m[1], text: m[2] } : { speaker: "Narrator", text: l };
  });
}

function rank(v: SpeechSynthesisVoice): number {
  const n = v.name.toLowerCase();
  let s = 0;
  if (/natural|neural|online/.test(n)) s += 10;
  if (/google/.test(n)) s += 3;
  if (/en-gb|en_gb/i.test(v.lang)) s += 2;
  if (/en-au|en_au|en-ie|en-us|en_us/i.test(v.lang)) s += 1;
  return s;
}

/**
 * Plays the recording file once, before the learner has submitted. It never receives the script, so the
 * answers are not in the page. Like the real test: a 30-second question preview, then one play with no restart.
 */
export function RecordingPlayer({ mp3 }: { mp3: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const [state, setState] = useState<"idle" | "countdown" | "playing" | "paused" | "finished">("idle");
  const [left, setLeft] = useState(30);
  const [error, setError] = useState(false);
  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);

  function start() {
    audio.current
      ?.play()
      .then(() => setState("playing"))
      .catch(() => {
        setError(true);
        setState("idle");
      });
  }
  function preview() {
    if (state !== "idle") return;
    setError(false);
    let n = 30;
    setLeft(n);
    setState("countdown");
    timer.current = setInterval(() => {
      n -= 1;
      setLeft(n);
      if (n <= 0) {
        if (timer.current) clearInterval(timer.current);
        start();
      }
    }, 1000);
  }
  function skip() {
    if (timer.current) clearInterval(timer.current);
    start();
  }
  function togglePause() {
    const a = audio.current;
    if (!a) return;
    if (a.paused) {
      a.play();
      setState("playing");
    } else {
      a.pause();
      setState("paused");
    }
  }

  return (
    <section className="card space-y-3 p-5 md:p-6">
      <p className="eyebrow">Recording</p>
      <audio ref={audio} src={mp3} preload="auto" onEnded={() => setState("finished")} />
      {state === "idle" ? (
        <button type="button" className="btn-primary" onClick={preview}>
          Start: 30 seconds to read the questions, then the recording plays once
        </button>
      ) : null}
      {state === "countdown" ? (
        <div className="flex flex-wrap items-center gap-3">
          <p className="font-medium">Read the questions. Recording starts in {left}s</p>
          <button type="button" className="btn-ghost text-sm" onClick={skip}>
            Start now
          </button>
        </div>
      ) : null}
      {state === "playing" || state === "paused" ? (
        <div className="flex flex-wrap items-center gap-3">
          <p className="font-medium">{state === "playing" ? "Playing: answer as you listen" : "Paused"}</p>
          <button type="button" className="btn-ghost text-sm" onClick={togglePause}>
            {state === "playing" ? "Pause" : "Resume"}
          </button>
        </div>
      ) : null}
      {state === "finished" ? <p className="font-medium">The recording has finished. Finish your answers, then submit. You can replay it line by line after submitting.</p> : null}
      {error ? <p className="text-sm text-[var(--danger)]">The recording could not start. Check your connection and try again.</p> : null}
      <p className="text-sm text-[var(--text-faint)]">One recording, played once, as in the real test. The script appears after you submit.</p>
    </section>
  );
}

export function VoicePlayer({
  lines,
  mp3,
  strictOnce,
}: {
  lines: string[];
  mp3: string;
  strictOnce: boolean;
}) {
  const parsed = useMemo(() => parse(lines), [lines]);
  const [supported, setSupported] = useState<boolean | null>(null);
  const [state, setState] = useState<"idle" | "playing" | "paused" | "finished">("idle");
  const [index, setIndex] = useState(0);
  const [rate, setRate] = useState(0.95);
  const [plays, setPlays] = useState(0);
  const [useMp3, setUseMp3] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => () => { if (timerRef.current) clearInterval(timerRef.current); }, []);
  const voicesRef = useRef<Record<string, SpeechSynthesisVoice | undefined>>({});
  const runId = useRef(0);
  const indexRef = useRef(0);
  const rateRef = useRef(rate);
  useEffect(() => {
    rateRef.current = rate;
  }, [rate]);

  // Pick one voice per speaker: different gender where the device offers it.
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- browser capability is only known after mount
      setSupported(false);
      return;
    }
    function assign() {
      const all = window.speechSynthesis.getVoices().filter((v) => /^en[-_]/i.test(v.lang));
      if (all.length === 0) return;
      const sorted = [...all].sort((a, b) => rank(b) - rank(a));
      const males = sorted.filter((v) => MALE_HINT.test(v.name));
      const females = sorted.filter((v) => FEMALE_HINT.test(v.name) && !MALE_HINT.test(v.name));
      const others = sorted.filter((v) => !males.includes(v) && !females.includes(v));
      const speakers = [...new Set(parsed.map((p) => p.speaker))];
      const pick: Record<string, SpeechSynthesisVoice | undefined> = {};
      speakers.forEach((sp, i) => {
        const wantMale = i % 2 === 1;
        const pool = wantMale ? [...males, ...others, ...females] : [...females, ...others, ...males];
        // avoid giving two speakers the same voice when there are alternatives
        const used = Object.values(pick);
        pick[sp] = pool.find((v) => !used.includes(v)) ?? pool[0] ?? sorted[0];
      });
      voicesRef.current = pick;
      setSupported(true);
    }
    assign();
    window.speechSynthesis.addEventListener("voiceschanged", assign);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", assign);
      window.speechSynthesis.cancel();
    };
  }, [parsed]);

  const speakFrom = useCallback(
    (start: number) => {
      const synth = window.speechSynthesis;
      synth.cancel();
      const id = ++runId.current;
      setState("playing");
      const next = (i: number) => {
        if (id !== runId.current) return;
        if (i >= parsed.length) {
          setState("finished");
          indexRef.current = 0;
          setIndex(0);
          return;
        }
        indexRef.current = i;
        setIndex(i);
        const u = new SpeechSynthesisUtterance(parsed[i].text);
        const v = voicesRef.current[parsed[i].speaker];
        if (v) {
          u.voice = v;
          u.lang = v.lang;
        } else u.lang = "en-GB";
        u.rate = rateRef.current;
        u.onend = () => {
          if (id !== runId.current) return;
          setTimeout(() => next(i + 1), 450);
        };
        u.onerror = () => {
          if (id !== runId.current) return;
          // "canceled" fires on pause/stop; anything else: move on instead of hanging.
          setTimeout(() => next(i + 1), 200);
        };
        synth.speak(u);
      };
      next(start);
    },
    [parsed],
  );

  function play() {
    if (strictOnce && plays >= 1 && state !== "paused") return;
    if (state !== "paused") setPlays((p) => p + 1);
    speakFrom(state === "paused" ? indexRef.current : 0);
  }
  // Real exams give 30 seconds to read the questions before the recording starts.
  function playWithPreview() {
    if (countdown !== null) return;
    let left = 30;
    setCountdown(left);
    const t = setInterval(() => {
      left -= 1;
      if (left <= 0) {
        clearInterval(t);
        setCountdown(null);
        play();
      } else setCountdown(left);
    }, 1000);
    timerRef.current = t;
  }
  function skipPreview() {
    if (timerRef.current) clearInterval(timerRef.current);
    setCountdown(null);
    play();
  }
  function pause() {
    runId.current++;
    window.speechSynthesis.cancel();
    setState("paused");
  }
  function stop() {
    runId.current++;
    window.speechSynthesis.cancel();
    indexRef.current = 0;
    setIndex(0);
    setState("idle");
  }

  const locked = strictOnce && plays >= 1 && state !== "playing" && state !== "paused";

  if (supported === false || useMp3) {
    return (
      <section className="card space-y-3 p-5 md:p-6">
        <p className="eyebrow">Recording</p>
        <audio controls preload="none" src={mp3} className="w-full" />
        <p className="text-sm text-[var(--text-faint)]">
          Single synthetic voice.{" "}
          {supported ? (
            <button type="button" className="underline" onClick={() => setUseMp3(false)}>
              Use multi-voice player
            </button>
          ) : (
            "This browser has no speech voices; try Chrome or Edge for the multi-voice player."
          )}
        </p>
      </section>
    );
  }

  return (
    <section className="card space-y-4 p-5 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="eyebrow">Recording · {strictOnce ? "play once (exam mode)" : "practice mode"}</p>
        <span className="text-xs text-[var(--text-faint)]">Plays: {plays}</span>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {state === "playing" ? (
          <button type="button" className="btn-primary" onClick={pause}>
            Pause
          </button>
        ) : countdown !== null ? (
          <button type="button" className="btn-primary" onClick={skipPreview}>
            Reading time {countdown}s · skip
          </button>
        ) : (
          <>
            <button
              type="button"
              className="btn-primary"
              onClick={strictOnce && plays === 0 ? playWithPreview : play}
              disabled={supported === null || locked}
            >
              {state === "paused" ? "Resume" : plays > 0 ? "Play again" : strictOnce ? "Start (30 s reading time)" : "Play recording"}
            </button>
            {strictOnce && plays === 0 ? (
              <button type="button" className="btn-ghost text-sm" onClick={play} disabled={supported === null}>
                Play now
              </button>
            ) : null}
          </>
        )}
        <button type="button" className="btn-ghost" onClick={stop} disabled={state === "idle"}>
          Stop
        </button>
        <label className="flex items-center gap-2 text-sm text-[var(--text-muted)]">
          Speed
          <select
            value={rate}
            onChange={(e) => setRate(Number(e.target.value))}
            className="input !w-auto !py-1"
            aria-label="Speech speed"
          >
            <option value={0.8}>Slow</option>
            <option value={0.95}>Normal</option>
            <option value={1.1}>Fast</option>
          </select>
        </label>
      </div>

      <div
        className="h-1.5 overflow-hidden rounded-full bg-[var(--surface-2)]"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={parsed.length}
        aria-valuenow={state === "finished" ? parsed.length : index}
        aria-label="Recording progress"
      >
        <div
          className="h-full rounded-full bg-[var(--accent)] transition-all"
          style={{ width: `${state === "finished" ? 100 : Math.round((index / parsed.length) * 100)}%` }}
        />
      </div>

      <p className="text-sm text-[var(--text-muted)]" role="status">
        {state === "playing"
          ? `Speaking: ${parsed[index]?.speaker}`
          : state === "finished"
            ? "Finished. Answer the questions, then submit."
            : locked
              ? "Exam mode: the recording plays once."
              : "Voices come from your device. Chrome or Edge give the most natural sound."}
      </p>

      <label className="flex items-center gap-2 text-xs text-[var(--text-faint)]">
        <button type="button" className="underline" onClick={() => setUseMp3(true)}>
          Use the single-voice MP3 instead
        </button>
      </label>
    </section>
  );
}

/** Per-line replay buttons for the transcript view (dictation and shadowing). Same voice assignment. */
export function TranscriptPlayer({ lines, highlight = null }: { lines: string[]; highlight?: number | null }) {
  const parsed = useMemo(() => parse(lines), [lines]);
  const [playing, setPlaying] = useState<number | null>(null);
  const voices = useRef<Record<string, SpeechSynthesisVoice | undefined>>({});

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const assign = () => {
      const all = window.speechSynthesis.getVoices().filter((v) => /^en[-_]/i.test(v.lang));
      const sorted = [...all].sort((a, b) => rank(b) - rank(a));
      const males = sorted.filter((v) => MALE_HINT.test(v.name));
      const rest = sorted.filter((v) => !males.includes(v));
      const speakers = [...new Set(parsed.map((p) => p.speaker))];
      const pick: Record<string, SpeechSynthesisVoice | undefined> = {};
      speakers.forEach((sp, i) => {
        const pool = i % 2 === 1 ? [...males, ...rest] : [...rest, ...males];
        const used = Object.values(pick);
        pick[sp] = pool.find((v) => !used.includes(v)) ?? pool[0];
      });
      voices.current = pick;
    };
    assign();
    window.speechSynthesis.addEventListener("voiceschanged", assign);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", assign);
      window.speechSynthesis.cancel();
    };
  }, [parsed]);

  function say(i: number, slow: boolean) {
    const synth = window.speechSynthesis;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(parsed[i].text);
    const v = voices.current[parsed[i].speaker];
    if (v) {
      u.voice = v;
      u.lang = v.lang;
    }
    u.rate = slow ? 0.7 : 0.95;
    u.onend = () => setPlaying(null);
    u.onerror = () => setPlaying(null);
    setPlaying(i);
    synth.speak(u);
  }

  return (
    <div className="space-y-3">
      {parsed.map((l, i) => (
        <div
          key={i}
          id={highlight === i ? "evidence-line" : undefined}
          className="flex items-start gap-3 rounded-lg"
          style={highlight === i ? { background: "color-mix(in srgb, var(--warning) 38%, transparent)", padding: "4px 6px" } : undefined}
        >
          <div className="flex shrink-0 gap-1">
            <button
              type="button"
              className="btn-ghost !px-2 !py-1 text-xs"
              onClick={() => say(i, false)}
              aria-label={`Play line ${i + 1}`}
            >
              {playing === i ? "…" : "▶"}
            </button>
            <button
              type="button"
              className="btn-ghost !px-2 !py-1 text-xs"
              onClick={() => say(i, true)}
              aria-label={`Play line ${i + 1} slowly`}
            >
              slow
            </button>
          </div>
          <p className="text-sm leading-relaxed">
            <span className="font-medium">{l.speaker}:</span> {l.text}
          </p>
        </div>
      ))}
    </div>
  );
}
