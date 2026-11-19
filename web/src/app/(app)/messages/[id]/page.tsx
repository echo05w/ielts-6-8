import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ConversationView } from "./conversation-view";

export const metadata: Metadata = { title: "Conversation" };

export default async function ConversationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: conversations }, { data: messages }] = await Promise.all([
    supabase.rpc("my_conversations"),
    supabase
      .from("messages")
      .select("id, sender_id, body, created_at")
      .eq("conversation_id", id)
      .order("created_at", { ascending: true })
      .limit(500),
  ]);

  // Row-level security returns nothing for conversations you are not part of.
  const conv = ((conversations ?? []) as { conversation_id: string; other_display_name: string }[]).find(
    (c) => c.conversation_id === id,
  );
  if (!conv) notFound();

  return (
    <div className="space-y-6">
      <Link href="/messages" className="text-sm text-[var(--text-muted)] hover:text-[var(--text)]">
        ← Messages
      </Link>
      <header>
        <p className="eyebrow">Private conversation</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight md:text-3xl">{conv.other_display_name}</h1>
      </header>
      <ConversationView
        conversationId={id}
        myId={user!.id}
        initial={(messages ?? []) as { id: string; sender_id: string; body: string; created_at: string }[]}
      />
    </div>
  );
}
