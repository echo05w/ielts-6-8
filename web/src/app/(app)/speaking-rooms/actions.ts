"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type ActionResult = { ok: boolean; message: string; roomId?: string };

async function currentUserId() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, userId: user?.id ?? null };
}

/** Creates a room and adds the creator as a participant. */
export async function createRoom(): Promise<ActionResult> {
  const { supabase, userId } = await currentUserId();
  if (!userId) return { ok: false, message: "Please sign in again." };

  const { data, error } = await supabase
    .from("speaking_rooms")
    .insert({ created_by: userId })
    .select("id")
    .single();
  if (error || !data) return { ok: false, message: "Could not create the room." };

  const { error: pErr } = await supabase
    .from("speaking_room_participants")
    .insert({ room_id: data.id, user_id: userId, joined_at: new Date().toISOString() });
  if (pErr) return { ok: false, message: "Room created, but you could not join it." };

  revalidatePath("/speaking-rooms");
  return { ok: true, message: "Room created.", roomId: data.id };
}

/** Invites an accepted friend. The database refuses anyone else and anyone blocked. */
export async function inviteFriend(roomId: string, friendId: string): Promise<ActionResult> {
  const { supabase, userId } = await currentUserId();
  if (!userId) return { ok: false, message: "Please sign in again." };

  const { error } = await supabase
    .from("speaking_room_participants")
    .insert({ room_id: roomId, user_id: friendId });
  if (error) {
    // 23505: the friend already has a row in this room (for example they left it). Rooms are one-off.
    if (error.code === "23505") {
      return { ok: false, message: "This friend has already been in this room. Create a new room to talk again." };
    }
    return { ok: false, message: "You can only invite accepted friends." };
  }
  revalidatePath(`/speaking-rooms/${roomId}`);
  return { ok: true, message: "Invitation added." };
}

export async function markJoined(roomId: string): Promise<ActionResult> {
  const { supabase, userId } = await currentUserId();
  if (!userId) return { ok: false, message: "Please sign in again." };
  const { error } = await supabase
    .from("speaking_room_participants")
    .update({ joined_at: new Date().toISOString(), left_at: null })
    .eq("room_id", roomId)
    .eq("user_id", userId);
  if (error) return { ok: false, message: "Could not join." };
  return { ok: true, message: "Joined." };
}

export async function markLeft(roomId: string): Promise<ActionResult> {
  const { supabase, userId } = await currentUserId();
  if (!userId) return { ok: false, message: "Please sign in again." };
  const { error } = await supabase
    .from("speaking_room_participants")
    .update({ left_at: new Date().toISOString() })
    .eq("room_id", roomId)
    .eq("user_id", userId);
  if (error) return { ok: false, message: "Could not leave." };
  revalidatePath(`/speaking-rooms/${roomId}`);
  return { ok: true, message: "You left the room." };
}

/** Sends one signalling message (offer, answer, ICE candidate or hang-up) to another participant. */
export async function sendSignal(
  roomId: string,
  toUser: string,
  kind: "offer" | "answer" | "ice" | "bye",
  payload: Record<string, unknown>,
): Promise<ActionResult> {
  const { supabase, userId } = await currentUserId();
  if (!userId) return { ok: false, message: "Please sign in again." };
  const size = JSON.stringify(payload).length;
  if (size > 20_000) return { ok: false, message: "Signal too large." };

  const { error } = await supabase
    .from("room_signals")
    .insert({ room_id: roomId, from_user: userId, to_user: toUser, kind, payload });
  if (error) return { ok: false, message: "Could not send the signal." };
  return { ok: true, message: "" };
}

/** Reads and removes the signals addressed to the caller in this room. */
export async function receiveSignals(roomId: string): Promise<{
  ok: boolean;
  signals: {
    id: number;
    from_user: string;
    kind: "offer" | "answer" | "ice" | "bye";
    payload: Record<string, unknown>;
    /** Milliseconds since the signal was stored (server clock), so the browser can skip stale offers. */
    age_ms: number;
  }[];
}> {
  const { supabase, userId } = await currentUserId();
  if (!userId) return { ok: false, signals: [] };

  const { data, error } = await supabase
    .from("room_signals")
    .select("id, from_user, kind, payload, created_at")
    .eq("room_id", roomId)
    .eq("to_user", userId)
    .order("id", { ascending: true })
    .limit(100);
  if (error || !data) return { ok: false, signals: [] };

  if (data.length > 0) {
    await supabase
      .from("room_signals")
      .delete()
      .in("id", data.map((s) => s.id));
  }
  const now = Date.now();
  return {
    ok: true,
    signals: data.map(({ created_at, ...s }) => ({
      ...s,
      age_ms: Math.max(0, now - Date.parse(created_at as string)),
    })) as never,
  };
}
