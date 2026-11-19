"use client";

import { useState, useTransition } from "react";
import { setShareAchievements } from "./actions";

export function ShareToggle({ initial }: { initial: boolean }) {
  const [on, setOn] = useState(initial);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  function toggle() {
    const next = !on;
    setMessage("");
    startTransition(async () => {
      const res = await setShareAchievements(next);
      if (res.ok) setOn(next);
      setMessage(res.message);
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-4">
        <span className="text-sm">Share my achievements with friends</span>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          disabled={pending}
          onClick={toggle}
          className={on ? "btn-primary text-sm" : "btn-ghost text-sm"}
        >
          {on ? "On" : "Off"}
        </button>
      </div>
      {message ? <p role="status" className="text-sm text-[var(--text-muted)]">{message}</p> : null}
    </div>
  );
}
