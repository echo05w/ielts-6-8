import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { NewConversation } from "./new-conversation";

export const metadata: Metadata = { title: "Messages" };

export default async function MessagesPage() {
  const supabase = await createClient();
  const [{ data: conversations }, { data: friendships }] = await Promise.all([
    supabase.rpc("my_conversations"),
    supabase.rpc("my_friendships"),
  ]);

  const friends = ((friendships ?? []) as { other_id: string; other_display_name: string; other_username: string | null; status: string }[])
    .filter((f) => f.status === "accepted");

  const list = (conversations ?? []) as {
    conversation_id: string;
    other_display_name: string;
    other_username: string | null;
    last_message_at: string | null;
    last_message_body: string | null;
    unread_count: number;
  }[];

  return (
    <div className="space-y-8">
      <header>
        <p className="eyebrow">Community</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">Messages</h1>
        <p className="mt-3 max-w-2xl text-[var(--text-muted)]">
          Private messages with accepted friends only. Messages are not visible to anyone else, including administrators in the app.
        </p>
      </header>

      <NewConversation friends={friends.map((f) => ({ id: f.other_id, name: f.other_display_name }))} />

      <section className="space-y-3">
        {list.length === 0 ? (
          <p className="text-sm text-[var(--text-faint)]">No conversations yet.</p>
        ) : null}
        {list.map((c) => (
          <Link
            key={c.conversation_id}
            href={`/messages/${c.conversation_id}`}
            className="card flex items-center justify-between gap-4 p-4 transition-colors hover:bg-[var(--surface)]"
          >
            <div className="min-w-0">
              <p className="font-medium">{c.other_display_name}</p>
              <p className="truncate text-sm text-[var(--text-muted)]">{c.last_message_body ?? "No messages yet"}</p>
            </div>
            {c.unread_count > 0 ? (
              <span className="rounded-full bg-[var(--accent)] px-2.5 py-0.5 text-xs font-semibold text-white">
                {c.unread_count}
              </span>
            ) : null}
          </Link>
        ))}
      </section>
    </div>
  );
}
