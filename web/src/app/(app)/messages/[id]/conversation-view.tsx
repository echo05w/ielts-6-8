"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { markRead, sendMessage } from "../actions";
import { LocalTime } from "@/components/local-time";

type Msg = { id: string; sender_id: string; body: string; created_at: string };

const REFRESH_MS = 5000; // fallback polling while realtime is not connected
const LIVE_REFRESH_MS = 30000; // safety net once realtime is connected

/**
 * "connecting" → socket not ready yet; "live" → subscribed to the messages channel;
 * "polling" → realtime unavailable (not enabled for the table, blocked network, …), so we poll.
 * `confirmed` becomes true the first time a realtime INSERT actually arrives, which is the only
 * proof that the owner's "enable realtime for messages" step worked.
 */
type LiveState = "connecting" | "live" | "polling";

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
  const [live, setLive] = useState<LiveState>("connecting");
  const [confirmed, setConfirmed] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  // Mark as read on open and whenever new messages arrive.
  useEffect(() => {
    markRead(conversationId).catch(() => {});
  }, [conversationId, initial.length]);

  // Live delivery: refresh when a new message is inserted into this conversation.
  // Polling below stays as a fallback if the realtime connection drops.
  useEffect(() => {
    const supabase = createClient();
    let cancelled = false;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    void (async () => {
      // Realtime applies RLS as the signed-in user, so the socket must carry the user's access token.
      // Without it the channel still reports SUBSCRIBED but every INSERT is filtered out (seen live on
      // 20 Nov 2026: messages only arrived through the 30 s safety poll).
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (session?.access_token) await supabase.realtime.setAuth(session.access_token);
      if (cancelled) return;
      channel = supabase
        .channel(`conversation-${conversationId}`)
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${conversationId}` },
          () => {
            setConfirmed(true);
            router.refresh();
          },
        )
        .subscribe((status) => {
          if (status === "SUBSCRIBED") setLive("live");
          else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") setLive("polling");
        });
    })();

    return () => {
      cancelled = true;
      if (channel) void supabase.removeChannel(channel);
    };
  }, [conversationId, router]);

  // Poll for new messages: often while realtime is down, rarely as a safety net once it is up.
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, live === "live" ? LIVE_REFRESH_MS : REFRESH_MS);
    return () => clearInterval(id);
  }, [router, live]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [initial.length]);

  function send(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const body = text;
    startTransition(async () => {
      try {
        const res = await sendMessage(conversationId, body);
        if (res.ok) {
          setText("");
          router.refresh();
        } else {
          setError(res.message);
        }
      } catch {
        setError("Could not reach the server. Your message was not sent; it is still in the box.");
      }
    });
  }

  // Enter sends; Shift+Enter adds a new line. Ignore Enter while an IME is composing.
  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (!pending && text.trim().length > 0) e.currentTarget.form?.requestSubmit();
    }
  }

  const liveLabel =
    live === "live"
      ? confirmed
        ? "Live · new messages arrive instantly"
        : "Live connection open · checking every 30 s as a backup"
      : live === "polling"
        ? "Realtime unavailable · checking for new messages every 5 s"
        : "Connecting…";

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
                  <LocalTime iso={m.created_at} />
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
          onKeyDown={onKeyDown}
          placeholder="Write a message (Enter to send, Shift+Enter for a new line)"
        />
        <button type="submit" disabled={pending || text.trim().length === 0} className="btn-primary self-end whitespace-nowrap">
          {pending ? "Sending…" : "Send"}
        </button>
      </form>
      {error ? <p role="status" className="text-sm text-[var(--danger)]">{error}</p> : null}
      <p className="flex items-center gap-2 text-xs text-[var(--text-faint)]" aria-live="polite">
        <span
          aria-hidden
          className={`inline-block h-2 w-2 rounded-full ${
            live === "live" ? "bg-[var(--success)]" : live === "polling" ? "bg-[var(--warning)]" : "bg-[var(--text-faint)]"
          }`}
        />
        {liveLabel}
      </p>
    </section>
  );
}
