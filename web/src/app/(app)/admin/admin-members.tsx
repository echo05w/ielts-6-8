"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setMemberApproval } from "./actions";
import { LocalTime } from "@/components/local-time";

type Member = { email: string; note: string | null; approved: boolean; added_at: string };

export function AdminMembers({ members }: { members: Member[] }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  function run(address: string, approved: boolean) {
    setMessage("");
    startTransition(async () => {
      const res = await setMemberApproval(address, approved);
      setMessage(res.message);
      if (res.ok) {
        setEmail("");
        router.refresh();
      }
    });
  }

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-semibold">Members</h2>

      <form
        className="card flex flex-col gap-3 p-4 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault();
          run(email, true);
        }}
      >
        <label htmlFor="new-email" className="sr-only">Email to approve</label>
        <input
          id="new-email"
          type="email"
          className="input"
          placeholder="Google account email to approve"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <button type="submit" disabled={pending} className="btn-primary whitespace-nowrap">Approve</button>
      </form>

      {message ? <p role="status" className="text-sm text-[var(--text-muted)]">{message}</p> : null}

      <ul className="card divide-y divide-[var(--border)]">
        {members.length === 0 ? <li className="p-4 text-sm text-[var(--text-faint)]">No members listed.</li> : null}
        {members.map((m) => (
          <li key={m.email} className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="min-w-0">
              <p className="truncate font-medium">{m.email}</p>
              <p className="text-xs text-[var(--text-faint)]">
                {m.approved ? "Approved" : "Revoked"} · added <LocalTime iso={m.added_at} mode="date" />
              </p>
            </div>
            {m.approved ? (
              <button type="button" disabled={pending} onClick={() => run(m.email, false)} className="btn-ghost text-sm">
                Revoke access
              </button>
            ) : (
              <button type="button" disabled={pending} onClick={() => run(m.email, true)} className="btn-primary text-sm">
                Approve again
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
