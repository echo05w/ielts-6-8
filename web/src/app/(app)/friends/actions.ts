"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type ActionResult = { ok: boolean; message: string };

async function currentUserId() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, userId: user?.id ?? null };
}

function refresh() {
  revalidatePath("/friends");
  revalidatePath("/dashboard");
}

/** Looks up one approved member by exact username or invitation code. */
export async function findMember(query: string): Promise<
  ActionResult & { member?: { user_id: string; username: string | null; display_name: string } }
> {
  const q = query.trim();
  if (q.length < 3 || q.length > 64) return { ok: false, message: "Enter at least 3 characters." };
  const { supabase, userId } = await currentUserId();
  if (!userId) return { ok: false, message: "Please sign in again." };

  const { data, error } = await supabase.rpc("find_member", { p_query: q });
  if (error) return { ok: false, message: "Search failed. Try again." };
  const row = (data as { user_id: string; username: string | null; display_name: string }[] | null)?.[0];
  if (!row) return { ok: false, message: "No member matches that username or code." };
  return { ok: true, message: "Found", member: row };
}

export async function sendRequest(addresseeId: string): Promise<ActionResult> {
  const { supabase, userId } = await currentUserId();
  if (!userId) return { ok: false, message: "Please sign in again." };
  if (!addresseeId || addresseeId === userId) return { ok: false, message: "Choose another member." };

  const { error } = await supabase
    .from("friendships")
    .insert({ requester_id: userId, addressee_id: addresseeId, status: "pending" });
  if (error) {
    return {
      ok: false,
      message: error.code === "23505" ? "You already have a request or friendship with this member." : "Could not send the request.",
    };
  }
  refresh();
  return { ok: true, message: "Request sent." };
}

/** Addressee accepts or declines a pending request. The database rejects anyone else. */
export async function respondToRequest(friendshipId: string, accept: boolean): Promise<ActionResult> {
  const { supabase, userId } = await currentUserId();
  if (!userId) return { ok: false, message: "Please sign in again." };

  const { data, error } = await supabase
    .from("friendships")
    .update({ status: accept ? "accepted" : "declined" })
    .eq("id", friendshipId)
    .eq("addressee_id", userId)
    .eq("status", "pending")
    .select("id");
  if (error || !data || data.length === 0) return { ok: false, message: "That request is no longer pending." };
  refresh();
  return { ok: true, message: accept ? "Friend added." : "Request declined." };
}

/** Requester cancels their own pending request (deletes it). */
export async function cancelRequest(friendshipId: string): Promise<ActionResult> {
  const { supabase, userId } = await currentUserId();
  if (!userId) return { ok: false, message: "Please sign in again." };

  const { error } = await supabase
    .from("friendships")
    .delete()
    .eq("id", friendshipId)
    .eq("requester_id", userId)
    .eq("status", "pending");
  if (error) return { ok: false, message: "Could not cancel the request." };
  refresh();
  return { ok: true, message: "Request cancelled." };
}

/** Either party removes an accepted friendship. */
export async function removeFriend(friendshipId: string): Promise<ActionResult> {
  const { supabase, userId } = await currentUserId();
  if (!userId) return { ok: false, message: "Please sign in again." };

  const { error } = await supabase.from("friendships").delete().eq("id", friendshipId).eq("status", "accepted");
  if (error) return { ok: false, message: "Could not remove the friend." };
  refresh();
  return { ok: true, message: "Friend removed." };
}

/** Blocks another member. Uses the existing row if there is one, otherwise creates a block row. */
export async function blockMember(otherId: string, existingFriendshipId: string | null): Promise<ActionResult> {
  const { supabase, userId } = await currentUserId();
  if (!userId) return { ok: false, message: "Please sign in again." };
  if (!otherId || otherId === userId) return { ok: false, message: "Invalid member." };

  if (existingFriendshipId) {
    const { error } = await supabase
      .from("friendships")
      .update({ status: "blocked" })
      .eq("id", existingFriendshipId);
    if (error) return { ok: false, message: "Could not block this member." };
  } else {
    const { error } = await supabase.from("friendships").insert({
      requester_id: userId,
      addressee_id: otherId,
      status: "blocked",
      blocked_by: userId,
    });
    if (error) return { ok: false, message: "Could not block this member." };
  }
  refresh();
  return { ok: true, message: "Member blocked." };
}

/** Only the person who blocked can unblock. */
export async function unblockMember(friendshipId: string): Promise<ActionResult> {
  const { supabase, userId } = await currentUserId();
  if (!userId) return { ok: false, message: "Please sign in again." };

  const { error } = await supabase
    .from("friendships")
    .delete()
    .eq("id", friendshipId)
    .eq("blocked_by", userId)
    .eq("status", "blocked");
  if (error) return { ok: false, message: "Could not unblock." };
  refresh();
  return { ok: true, message: "Member unblocked." };
}
