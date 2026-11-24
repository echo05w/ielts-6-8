"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Free speaking check, entirely in the browser:
 *  - MediaRecorder keeps your voice in memory so you can play it back (never uploaded),
 *  - the browser's built-in speech recognition (Chrome, Edge, Safari) types what it heard, live.
 * Chrome and Edge send the audio to their own speech service to do this; the app itself sends nothing.
 */

type SRResult = { isFinal: boolean; 0: { transcript: string } };
type SREvent = { resultIndex: number; results: ArrayLike<SRResult> };
type SR = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: SREvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};
type SRCtor = new () => SR;

function recognitionCtor(): SRCtor | null {
  const w = window as unknown as { SpeechRecognition?: SRCtor; webkitSpeechRecognition?: SRCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const FILLERS = /\b(um+|uh+|er+|erm|you know|i mean|like)\b/gi;
const wordCount = (t: string) => (t.trim() ? t.trim().split(/\s+/).length : 0);
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export function SpeakingRecorder() {
  const [phase, setPhase] = useState<"idle" | "recording" | "done">("idle");
  const [finalText, setFinalText] = useState("");
  const [interim, setInterim] = useState("");
  const [seconds, setSeconds] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [textSupported, setTextSupported] = useState(true);

  const recordingRef = useRef(false);
  const finalRef = useRef("");
  const streamRef = useRef<MediaStream | null>(null);
  const mediaRef = useRef<MediaRecorder | null>(null);
  const recRef = useRef<SR | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const urlRef = useRef<string | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser capability is only known after mount
    setTextSupported(recognitionCtor() !== null);
    return () => {
      recordingRef.current = false;
      recRef.current?.abort();
      mediaRef.current?.state === "recording" && mediaRef.current.stop();
      streamRef.current?.getTracks().forEach((t) => t.stop());
      if (timerRef.current) clearInterval(timerRef.current);
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    };
  }, []);

  async function start() {
    setError("");
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("This browser cannot record audio. Try Chrome, Edge or Safari.");
      return;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setError("The microphone is blocked. Allow it in the address bar (the lock icon), then try again.");
      return;
    }
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null;
    setAudioUrl(null);
    finalRef.current = "";
    setFinalText("");
    setInterim("");
    setSeconds(0);
    streamRef.current = stream;

    const chunks: BlobPart[] = [];
    const media = new MediaRecorder(stream);
    media.ondataavailable = (e) => e.data.size > 0 && chunks.push(e.data);
    media.onstop = () => {
      const blob = new Blob(chunks, { type: media.mimeType || "audio/webm" });
      const url = URL.createObjectURL(blob);
      urlRef.current = url;
      setAudioUrl(url);
    };
    mediaRef.current = media;
    media.start();

    const Ctor = recognitionCtor();
    if (Ctor) {
      const rec = new Ctor();
      rec.lang = "en-GB";
      rec.continuous = true;
      rec.interimResults = true;
      rec.onresult = (e) => {
        let tmp = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const r = e.results[i];
          if (r.isFinal) {
            finalRef.current = (finalRef.current + " " + r[0].transcript).trim();
          } else tmp += r[0].transcript;
        }
        setFinalText(finalRef.current);
        setInterim(tmp);
      };
      rec.onerror = (e) => {
        if (e.error === "not-allowed" || e.error === "service-not-allowed") setError("The browser's speech recognition is blocked. Your recording still works.");
      };
      // Chrome stops listening after a pause: start again while we are still recording.
      rec.onend = () => {
        if (recordingRef.current) {
          try {
            rec.start();
          } catch {
            /* already started */
          }
        }
      };
      recRef.current = rec;
      try {
        rec.start();
      } catch {
        /* ignore */
      }
    }

    recordingRef.current = true;
    setPhase("recording");
    timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000);
  }

  function stop() {
    recordingRef.current = false;
    recRef.current?.stop();
    if (mediaRef.current?.state === "recording") mediaRef.current.stop();
    streamRef.current?.getTracks().forEach((t) => t.stop());
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    setFinalText((t) => (t + " " + interim).trim());
    setInterim("");
    setPhase("done");
  }

  function reset() {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null;
    setAudioUrl(null);
    setFinalText("");
    setInterim("");
    setSeconds(0);
    setPhase("idle");
  }

  function sendToAi() {
    window.dispatchEvent(new CustomEvent("speaking-transcript", { detail: finalText }));
    document.getElementById("ai-speaking-title")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  const words = wordCount(finalText + " " + interim);
  const wpm = seconds >= 8 ? Math.round((words / seconds) * 60) : null;
  const fillers = (finalText.match(FILLERS) ?? []).length;

  return (
    <section className="card space-y-4 p-5 md:p-6" aria-labelledby="recorder-title">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="recorder-title" className="eyebrow">
          Record yourself and see what you said (free)
        </h2>
        <span className="text-xs text-[var(--text-faint)]">Stays in your browser</span>
      </div>

      {phase === "idle" ? (
        <>
          <p className="text-sm text-[var(--text-muted)]">
            Press record, speak your answer, press stop. You get your own voice back to listen to, and the words your browser heard, so you can see
            mistakes, hesitations and your speed.
          </p>
          <button type="button" className="btn-primary" onClick={start}>
            ● Start recording
          </button>
          {!textSupported ? (
            <p className="text-xs text-[var(--text-faint)]">
              This browser can record but cannot type what you say. Chrome, Edge or Safari can do both.
            </p>
          ) : null}
        </>
      ) : null}

      {phase === "recording" ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" className="btn-primary" onClick={stop}>
              ■ Stop
            </button>
            <span className="flex items-center gap-2 text-sm" role="timer">
              <span className="inline-block h-2.5 w-2.5 animate-pulse rounded-full bg-[var(--danger)]" aria-hidden />
              Recording {mmss(seconds)}
            </span>
          </div>
          <p className="min-h-16 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-3 text-sm leading-relaxed" aria-live="off">
            {finalText}
            <span className="text-[var(--text-faint)]"> {interim}</span>
            {!finalText && !interim ? <span className="text-[var(--text-faint)]">{textSupported ? "Listening… start speaking." : "Recording (live text is not available in this browser)."}</span> : null}
          </p>
        </div>
      ) : null}

      {phase === "done" ? (
        <div className="space-y-4">
          {audioUrl ? (
            <div>
              <p className="mb-1 text-sm font-medium">Listen back</p>
              <audio controls src={audioUrl} className="w-full" />
            </div>
          ) : (
            <p className="text-sm text-[var(--text-muted)]">Preparing your recording…</p>
          )}

          <div>
            <label htmlFor="rec-transcript" className="mb-1 block text-sm font-medium">
              What the browser heard (fix any mistakes it made)
            </label>
            <textarea
              id="rec-transcript"
              value={finalText}
              onChange={(e) => setFinalText(e.target.value)}
              rows={6}
              className="w-full rounded-lg border border-[var(--border)] bg-transparent p-3 text-sm"
              placeholder={textSupported ? "Nothing was heard. Check your microphone and try again." : "Type what you said here, or use your phone's voice typing."}
            />
          </div>

          <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <div className="rounded-xl bg-[var(--surface-2)] p-3">
              <dt className="text-xs text-[var(--text-faint)]">Length</dt>
              <dd className="font-semibold">{mmss(seconds)}</dd>
            </div>
            <div className="rounded-xl bg-[var(--surface-2)] p-3">
              <dt className="text-xs text-[var(--text-faint)]">Words</dt>
              <dd className="font-semibold">{wordCount(finalText)}</dd>
            </div>
            <div className="rounded-xl bg-[var(--surface-2)] p-3">
              <dt className="text-xs text-[var(--text-faint)]">Pace</dt>
              <dd className="font-semibold">{wpm ? `${wpm} words/min` : "–"}</dd>
            </div>
            <div className="rounded-xl bg-[var(--surface-2)] p-3">
              <dt className="text-xs text-[var(--text-faint)]">Fillers (um, er, like…)</dt>
              <dd className="font-semibold">{fillers}</dd>
            </div>
          </dl>
          <p className="text-xs text-[var(--text-faint)]">
            Natural pace is roughly 120 to 160 words a minute. If the browser misheard a word, that word may be unclear to a listener too: replay and check it.
            Part 2 should last about 2 minutes.
          </p>

          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn-primary" onClick={sendToAi} disabled={wordCount(finalText) < 5}>
              Use this for AI comments
            </button>
            <button type="button" className="btn-ghost" onClick={reset}>
              Record again
            </button>
          </div>
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="text-sm text-[var(--danger)]">
          {error}
        </p>
      ) : null}
      <p className="text-xs text-[var(--text-faint)]">
        Your voice is kept only in this page&apos;s memory and is gone when you leave. Live text uses your browser&apos;s own speech service (Chrome and Edge
        send the audio to Google or Microsoft for this). Nothing goes to this app unless you press &ldquo;Use this for AI comments&rdquo; and then ask for them.
      </p>
    </section>
  );
}
