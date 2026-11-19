"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createRoom } from "./actions";

export function CreateRoomButton() {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  function create() {
    setMessage("");
    startTransition(async () => {
      const res = await createRoom();
      if (res.ok && res.roomId) router.push(`/speaking-rooms/${res.roomId}`);
      else setMessage(res.message);
    });
  }

  return (
    <section className="card flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-[var(--text-muted)]">Create a room, then invite one friend to talk with you.</p>
      <button type="button" onClick={create} disabled={pending} className="btn-primary whitespace-nowrap">
        {pending ? "Creating…" : "Create room"}
      </button>
      {message ? <p role="status" className="text-sm text-[var(--danger)]">{message}</p> : null}
    </section>
  );
}
