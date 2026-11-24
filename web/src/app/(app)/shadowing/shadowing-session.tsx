"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type Line = { speaker: string; text: string };
type Step = "listen" | "repeat" | "check" | "done";

const MALE = /\b(ryan|guy|davis|brian|christopher|eric|george|mark|david|james|daniel|alex|thomas|oliver|fred|roger|steffan|male|ravi|liam|william)\b/i;
const rank = (v: SpeechSynthesisVoice) =>
  (/natural|neural|online/i.test(v.name) ? 10 : 0) + (/google/i.test(v.name) ? 3 : 0) + (/en[-_]gb/i.test(v.lang) ? 2 : /en[-_](au|us|ie)/i.test(v.lang) ? 1 : 0);

export function ShadowingSession({ lines }: { lines: Line[] }) {
  const [i, setI] = useState(0);
  const [step, setStep] = useState<Step>("listen");
  const [good, setGood] = useState(0);
  const [heard, setHeard] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  const [supported, setSupported] = useState<boolean | null>(null);
  const voices = useRef<Record<string, SpeechSynthesisVoice | undefined>>({});
  const speakers = useMemo(() => [...new Set(lines.map((l) => l.speaker))], [lines]);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- capability is only known after mount
      setSupported(false);
      return;
    }
    const assign = () => {
      const en = window.speechSynthesis.getVoices().filter((v) => /^en[-_]/i.test(v.lang)).sort((a, b) => rank(b) - rank(a));
      if (en.length === 0) return;
      const males = en.filter((v) => MALE.test(v.name));
      const rest = en.filter((v) => !males.includes(v));
      const pick: Record<string, SpeechSynthesisVoice | undefined> = {};
      speakers.forEach((s, k) => {
        const pool = k % 2 === 1 ? [...males, ...rest] : [...rest, ...males];
        const used = Object.values(pick);
        pick[s] = pool.find((v) => !used.includes(v)) ?? pool[0];
      });
      voices.current = pick;
      setSupported(true);
    };
    assign();
    window.speechSynthesis.addEventListener("voiceschanged", assign);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", assign);
      window.speechSynthesis.cancel();
    };
  }, [speakers]);

  function say(slow: boolean) {
    const synth = window.speechSynthesis;
    synth.cancel();
    const l = lines[i];
    const u = new SpeechSynthesisUtterance(l.text);
    const v = voices.current[l.speaker];
    if (v) {
      u.voice = v;
      u.lang = v.lang;
    } else u.lang = "en-GB";
    u.rate = slow ? 0.7 : 0.95;
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    setSpeaking(true);
    setHeard((h) => h + 1);
    synth.speak(u);
  }

  function next(matched: boolean) {
    if (matched) setGood((g) => g + 1);
    window.speechSynthesis?.cancel();
    if (i + 1 >= lines.length) setStep("done");
    else {
      setI(i + 1);
      setStep("listen");
    }
  }

  if (supported === false) {
    return <p className="card p-6 text-[var(--text-muted)]">This browser has no speech voices. Try Chrome or Edge, or practise with the BBC clips listed on today&apos;s Listening plan.</p>;
  }

  if (step === "done") {
    return (
      <section className="card space-y-3 p-6">
        <p className="eyebrow">Finished</p>
        <p className="display text-2xl font-bold">
          {good} of {lines.length} lines matched
        </p>
        <p className="text-sm text-[var(--text-muted)]">
          Lines you marked &ldquo;again&rdquo; are the ones to repeat tomorrow. Record yourself once on your phone and compare it with the voice: your ear catches what your mouth misses.
        </p>
        <button
          type="button"
          className="btn-ghost"
          onClick={() => {
            setI(0);
            setGood(0);
            setHeard(0);
            setStep("listen");
          }}
        >
          Do these five again
        </button>
      </section>
    );
  }

  const l = lines[i];
  return (
    <section className="card space-y-6 p-5 md:p-6">
      <div className="flex items-center justify-between text-sm text-[var(--text-muted)]">
        <span className="eyebrow">
          Line {i + 1} of {lines.length}
        </span>
        <span>{good} matched</span>
      </div>
      <div className="belt" role="progressbar" aria-valuemin={0} aria-valuemax={lines.length} aria-valuenow={i}>
        <span style={{ width: `${(i / lines.length) * 100}%` }} />
      </div>

      {step === "listen" ? (
        <div className="space-y-4">
          <p className="font-medium">1. Listen. Do not read yet.</p>
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn-primary" onClick={() => say(false)} disabled={supported === null}>
              {speaking ? "Playing…" : "▶ Play"}
            </button>
            <button type="button" className="btn-ghost" onClick={() => say(true)} disabled={supported === null}>
              Slow
            </button>
            <button type="button" className="btn-ghost" disabled={heard === 0} onClick={() => setStep("repeat")}>
              I have listened, next
            </button>
          </div>
        </div>
      ) : null}

      {step === "repeat" ? (
        <div className="space-y-4">
          <p className="font-medium">2. Say it out loud, copying the rhythm and stress. Then check.</p>
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn-ghost" onClick={() => say(false)}>
              ▶ Hear it again
            </button>
            <button type="button" className="btn-primary" onClick={() => setStep("check")}>
              I said it
            </button>
          </div>
        </div>
      ) : null}

      {step === "check" ? (
        <div className="space-y-4">
          <p className="font-medium">3. Check against the text.</p>
          <p className="rounded-xl bg-[var(--accent-soft)] p-4 text-lg leading-relaxed">{l.text}</p>
          <p className="text-sm text-[var(--text-muted)]">Did you keep the same stress on the important words, and the same pauses?</p>
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn-primary" onClick={() => next(true)}>
              Matched
            </button>
            <button type="button" className="btn-ghost" onClick={() => next(false)}>
              Again tomorrow
            </button>
            <button type="button" className="btn-ghost" onClick={() => say(true)}>
              ▶ Slow
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
