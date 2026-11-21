"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createTelegramCode, unlinkTelegram } from "./telegram-actions";

export function TelegramCard({ linked, botUsername }: { linked: boolean; botUsername: string | null }) {
  const router = useRouter();
  const [code, setCode] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  function make() {
    setMessage("");
    startTransition(async () => {
      const r = await createTelegramCode();
      if (r.ok && r.code) setCode(r.code);
      else setMessage(r.message);
    });
  }
  function unlink() {
    startTransition(async () => {
      const r = await unlinkTelegram();
      setMessage(r.message);
      if (r.ok) router.refresh();
    });
  }

  return (
    <div className="space-y-3">
      {linked ? (
        <>
          <p className="text-sm">✅ A Telegram chat is connected. Send /today to the bot.</p>
          <button type="button" onClick={unlink} disabled={pending} className="btn-ghost text-sm">
            Disconnect Telegram
          </button>
        </>
      ) : (
        <>
          <button type="button" onClick={make} disabled={pending} className="btn-primary">
            {pending ? "Creating…" : "Connect Telegram"}
          </button>
          {code ? (
            <div className="space-y-2 text-sm">
              <p>
                Send this to the bot within 15 minutes:{" "}
                <code className="rounded bg-[var(--surface-2)] px-2 py-1 text-base">/start {code}</code>
              </p>
              {botUsername ? (
                <a className="underline" href={`https://t.me/${botUsername}?start=${code}`} target="_blank" rel="noopener noreferrer">
                  Open the bot in Telegram
                </a>
              ) : null}
            </div>
          ) : null}
        </>
      )}
      {message ? <p role="status" className="text-sm text-[var(--text-muted)]">{message}</p> : null}
    </div>
  );
}
