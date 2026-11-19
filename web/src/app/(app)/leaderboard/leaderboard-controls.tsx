"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setLeaderboardOptIn } from "./actions";

export function LeaderboardControls({ optedIn }: { optedIn: boolean }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  function toggle(next: boolean) {
    setMessage("");
    startTransition(async () => {
      const res = await setLeaderboardOptIn(next);
      setMessage(res.message);
      if (res.ok) router.refresh();
    });
  }

  return (
    <section className="card flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between md:p-6">
      <div>
        <p className="font-medium">{optedIn ? "You are on the friends leaderboard" : "You are not on the leaderboard"}</p>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Only accepted friends who are also on the leaderboard can see your row. You can leave at any time.
        </p>
        {message ? <p role="status" className="mt-2 text-sm text-[var(--success)]">{message}</p> : null}
      </div>
      <button
        type="button"
        disabled={pending}
        onClick={() => toggle(!optedIn)}
        className={optedIn ? "btn-ghost whitespace-nowrap" : "btn-primary whitespace-nowrap"}
      >
        {pending ? "Saving…" : optedIn ? "Leave leaderboard" : "Join leaderboard"}
      </button>
    </section>
  );
}
