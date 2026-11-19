"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type ActionResult = { ok: boolean; message: string; conversationId?: string };

async function currentUserId() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, userId: user?.id ?? null };
}

/** Opens a conversation with an accepted, unblocked friend. The database checks the friendship. */
export async function startConversation(friendId: string): Promise<ActionResult> {
  const { supabase, userId } = await currentUserId();
  if (!userId) return { ok: false, message: "Please sign in again." };
  const { data, error } = await supabase.rpc("start_conversation", { p_friend: friendId });
  if (error || !data) return { ok: false, message: "You can only message accepted friends." };
  revalidatePath("/messages");
  return { ok: true, message: "Conversation ready.", conversationId: data as string };
}

/** Sends a message. Empty and oversized messages are refused before they reach the database. */
export async function sendMessage(conversationId: string, body: string): Promise<ActionResult> {
  const text = body.trim();
  if (text.length < 1) return { ok: false, message: "Write a message first." };
  if (text.length > 2000) return { ok: false, message: "Messages are limited to 2000 characters." };

  const { supabase, userId } = await currentUserId();
  if (!userId) return { ok: false, message: "Please sign in again." };

  const { error } = await supabase
    .from("messages")
    .insert({ conversation_id: conversationId, sender_id: userId, body: text });
  if (error) return { ok: false, message: "Message not sent. You may no longer be friends." };

  revalidatePath(`/messages/${conversationId}`);
  revalidatePath("/messages");
  return { ok: true, message: "Sent." };
}

/** Marks a conversation as read up to now for the signed-in learner. */
export async function markRead(conversationId: string): Promise<ActionResult> {
  const { supabase, userId } = await currentUserId();
  if (!userId) return { ok: false, message: "Please sign in again." };
  const { error } = await supabase
    .from("conversation_members")
    .update({ last_read_at: new Date().toISOString() })
    .eq("conversation_id", conversationId)
    .eq("user_id", userId);
  if (error) return { ok: false, message: "Could not update." };
  return { ok: true, message: "" };
}
