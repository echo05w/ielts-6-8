"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { askBob } from "@/app/(app)/bob/actions";
import { setSound, soundOn } from "@/lib/bob-sounds";

type Msg = { role: "user" | "bob"; text: string };

const CHIPS = [
  "Explain a grammar point to me",
  "Give me a Speaking Part 2 topic",
  "Check my sentence",
  "Quiz me on 5 academic words",
];

const HELLO: Msg = {
  role: "bob",
  text: "Meow! I'm Bob. Ask me anything about IELTS or English: grammar, vocabulary, a sentence to check, or a quick quiz. I'm an AI, so double-check anything important.",
};

export function BobChat() {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([HELLO]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [left, setLeft] = useState<number | null>(null);
  const [pending, startTransition] = useTransition();
  const [sound, setSoundState] = useState<boolean>(() => soundOn());
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs, open, pending]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function send(raw: string) {
    const q = raw.trim();
    if (!q || pending) return;
    setError("");
    setText("");
    const history = msgs.filter((m) => m !== HELLO);
    setMsgs((m) => [...m, { role: "user", text: q }]);
    startTransition(async () => {
      const r = await askBob(history, q);
      if (r.ok) {
        setMsgs((m) => [...m, { role: "bob", text: r.reply }]);
        setLeft(r.left);
      } else setError(r.message);
    });
  }

  return (
    <>
      <div className="bob-fab">
        {!open ? (
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Ask Bob the Cat"
            className="group relative grid h-16 w-16 place-items-center overflow-hidden rounded-full border-2 border-[var(--accent)] bg-[#c8102e] shadow-[0_14px_34px_-10px_rgba(200,16,46,0.9)] transition-transform hover:scale-105"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- small decorative mascot */}
            <img src="/img/bob.png" alt="" className="absolute -bottom-1 h-[88px] w-auto max-w-none object-cover" style={{ objectPosition: "top" }} />
          </button>
        ) : null}
      </div>

      {open ? (
        <div className="fixed inset-0 z-[60] flex items-end justify-center md:items-end md:justify-end md:p-6" role="dialog" aria-modal="true" aria-label="Chat with Bob the Cat">
          <button type="button" aria-label="Close chat" className="absolute inset-0 bg-black/50 md:bg-transparent" onClick={() => setOpen(false)} />
          <div className="relative flex h-[82dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[28px] border border-[var(--border-strong)] bg-[var(--bg-elevated)] shadow-2xl md:h-[600px] md:rounded-[28px]">
            <div className="flex items-center gap-3 border-b border-[var(--border)] bg-black px-4 py-3 text-[#f3efe6]">
              <span className="relative grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-full bg-[#c8102e]">
                {/* eslint-disable-next-line @next/next/no-img-element -- small decorative mascot */}
                <img src="/img/bob.png" alt="" className="absolute -bottom-1 h-[62px] w-auto max-w-none" style={{ objectPosition: "top" }} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="condensed text-2xl leading-none">BOB THE CAT</p>
                <p className="text-xs text-[#c9c2b3]">AI IELTS coach{left !== null ? ` · ${left} questions left today` : ""}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const next = !sound;
                  setSound(next);
                  setSoundState(next);
                }}
                aria-pressed={sound}
                aria-label={sound ? "Turn Bob's noises off" : "Turn Bob's noises on"}
                title={sound ? "Bob's noises: on" : "Bob's noises: off"}
                className="rounded-full border border-white/20 px-2.5 py-1.5 text-sm hover:bg-white/10"
              >
                {sound ? "🔊" : "🔇"}
              </button>
              <button type="button" onClick={() => setOpen(false)} className="rounded-full border border-white/20 px-3 py-1.5 text-sm hover:bg-white/10">
                Close
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
              {msgs.map((m, i) => (
                <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                  <p
                    className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                      m.role === "user" ? "rounded-br-md bg-[var(--accent-btn)] text-white" : "rounded-bl-md border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)]"
                    }`}
                  >
                    {m.text}
                  </p>
                </div>
              ))}
              {pending ? <p className="text-sm text-[var(--text-muted)]">Bob is thinking… 🐾</p> : null}
              {error ? <p role="alert" className="text-sm text-[var(--danger)]">{error}</p> : null}
              {msgs.length === 1 ? (
                <div className="flex flex-wrap gap-2 pt-1">
                  {CHIPS.map((c) => (
                    <button key={c} type="button" className="btn-ghost !min-h-0 !px-3 !py-1.5 text-xs" onClick={() => send(c)}>
                      {c}
                    </button>
                  ))}
                </div>
              ) : null}
              <div ref={endRef} />
            </div>

            <form
              className="flex items-end gap-2 border-t border-[var(--border)] p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
              onSubmit={(e) => {
                e.preventDefault();
                send(text);
              }}
            >
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send(text);
                  }
                }}
                rows={1}
                maxLength={600}
                placeholder="Ask Bob…"
                className="input max-h-28 min-h-11 flex-1 resize-none"
                aria-label="Message to Bob"
              />
              <button type="submit" className="btn-primary !px-4" disabled={pending || !text.trim()}>
                Send
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
