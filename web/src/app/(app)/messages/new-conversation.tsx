"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { startConversation } from "./actions";

export function NewConversation({ friends }: { friends: { id: string; name: string }[] }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  if (friends.length === 0) {
    return (
      <p className="card p-5 text-sm text-[var(--text-muted)]">
        Add a friend on the Friends page to start a conversation.
      </p>
    );
  }

  function open(id: string) {
    setMessage("");
    startTransition(async () => {
      const res = await startConversation(id);
      if (res.ok && res.conversationId) router.push(`/messages/${res.conversationId}`);
      else setMessage(res.message);
    });
  }

  return (
    <section className="card p-5 md:p-6">
      <p className="eyebrow">Start a conversation</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {friends.map((f) => (
          <button key={f.id} type="button" disabled={pending} onClick={() => open(f.id)} className="btn-ghost text-sm">
            {f.name}
          </button>
        ))}
      </div>
      {message ? <p role="status" className="mt-3 text-sm text-[var(--danger)]">{message}</p> : null}
    </section>
  );
}
