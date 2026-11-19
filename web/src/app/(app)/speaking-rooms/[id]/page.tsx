import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CallRoom } from "./call-room";

export const metadata: Metadata = { title: "Speaking room" };

export default async function RoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: room } = await supabase.from("speaking_rooms").select("id, created_by, closed_at").eq("id", id).maybeSingle();
  if (!room) notFound();

  const [{ data: participants }, { data: friends }] = await Promise.all([
    supabase.from("speaking_room_participants").select("user_id, joined_at, left_at").eq("room_id", id),
    supabase.rpc("my_friendships"),
  ]);

  const names = await supabase.rpc("my_friendships");
  const nameById = new Map<string, string>();
  for (const f of (names.data ?? []) as { other_id: string; other_display_name: string }[]) {
    nameById.set(f.other_id, f.other_display_name);
  }
  const active = (participants ?? []).filter((p) => p.left_at === null);
  const others = active.filter((p) => p.user_id !== user!.id);
  const invitable = ((friends ?? []) as { other_id: string; other_display_name: string; status: string }[])
    .filter((f) => f.status === "accepted" && !(participants ?? []).some((p) => p.user_id === f.other_id && p.left_at === null));

  return (
    <div className="space-y-8">
      <Link href="/speaking-rooms" className="text-sm text-[var(--text-muted)] hover:text-[var(--text)]">
        ← Speaking Rooms
      </Link>
      <header>
        <p className="eyebrow">Speaking room</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight md:text-3xl">
          {others.length > 0 ? `With ${nameById.get(others[0].user_id) ?? "a friend"}` : "Waiting for a friend"}
        </h1>
      </header>

      <CallRoom
        roomId={id}
        myId={user!.id}
        isCreator={room.created_by === user!.id}
        otherId={others[0]?.user_id ?? null}
        otherName={others[0] ? nameById.get(others[0].user_id) ?? "Friend" : null}
        invitable={invitable.map((f) => ({ id: f.other_id, name: f.other_display_name }))}
      />
    </div>
  );
}
