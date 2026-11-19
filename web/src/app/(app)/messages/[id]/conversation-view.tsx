"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { markRead, sendMessage } from "../actions";

type Msg = { id: string; sender_id: string; body: string; created_at: string };

const REFRESH_MS = 5000;

export function ConversationView({
  conversationId,
  myId,
  initial,
}: {
  conversationId: string;
  myId: string;
  initial: Msg[];
}) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const endRef = useRef<HTMLDivElement | null>(null);

  // Mark as read on open and whenever new messages arrive.
  useEffect(() => {
    void markRead(conversationId);
  }, [conversationId, initial.length]);

  // Live delivery: refresh when a new message is inserted into this conversation.
  // Polling below stays as a fallback if the realtime connection drops.
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`conversation-${conversationId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${conversationId}` },
        () => router.refresh(),
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [conversationId, router]);

  // Poll for new messages as a fallback.
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, REFRESH_MS);
    return () => clearInterval(id);
  }, [router]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [initial.length]);

  function send(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const body = text;
    startTransition(async () => {
      const res = await sendMessage(conversationId, body);
      if (res.ok) {
        setText("");
        router.refresh();
      } else {
        setError(res.message);
      }
    });
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="card flex max-h-[60vh] min-h-[200px] flex-col gap-3 overflow-y-auto p-4">
        {initial.length === 0 ? <p className="text-sm text-[var(--text-faint)]">No messages yet. Say hello.</p> : null}
        {initial.map((m) => {
          const mine = m.sender_id === myId;
          return (
            <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[80%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2 text-sm ${
                  mine ? "bg-[var(--accent-soft)]" : "bg-[var(--surface-2)]"
                }`}
              >
                <p>{m.body}</p>
                <p className="mt-1 text-[10px] text-[var(--text-faint)]">
                  {new Date(m.created_at).toLocaleString()}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      <form onSubmit={send} className="flex gap-3">
        <label htmlFor="msg" className="sr-only">Message</label>
        <textarea
          id="msg"
          className="input min-h-[48px] resize-y"
          rows={2}
          maxLength={2000}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Write a message"
        />
        <button type="submit" disabled={pending || text.trim().length === 0} className="btn-primary self-end whitespace-nowrap">
          {pending ? "Sending…" : "Send"}
        </button>
      </form>
      {error ? <p role="status" className="text-sm text-[var(--danger)]">{error}</p> : null}
    </section>
  );
}
