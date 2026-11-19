import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { CreateRoomButton } from "./create-room-button";
import { LocalTime } from "@/components/local-time";

export const metadata: Metadata = { title: "Speaking Rooms" };

export default async function SpeakingRoomsPage() {
  const supabase = await createClient();
  const { data: rooms } = await supabase
    .from("speaking_rooms")
    .select("id, created_at, closed_at, created_by")
    .is("closed_at", null)
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-8">
      <header>
        <p className="eyebrow">Community</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">Speaking Rooms</h1>
        <p className="mt-3 max-w-2xl text-[var(--text-muted)]">
          One-to-one audio practice with accepted friends. Calls are <strong>not recorded</strong>. Audio travels directly
          between your devices when the network allows it. There is no relay server, so calls on strict networks (office,
          school or hotel Wi-Fi, some mobile data, VPNs) may not connect.
        </p>
      </header>

      <CreateRoomButton />

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Your open rooms</h2>
        {(rooms ?? []).length === 0 ? (
          <p className="text-sm text-[var(--text-faint)]">No open rooms. Create one and invite a friend.</p>
        ) : null}
        {(rooms ?? []).map((r) => (
          <Link key={r.id} href={`/speaking-rooms/${r.id}`} className="card flex items-center justify-between p-4 hover:bg-[var(--surface)]">
            <span className="font-medium">Room from <LocalTime iso={r.created_at} /></span>
            <span className="text-sm text-[var(--accent)]">Open</span>
          </Link>
        ))}
      </section>
    </div>
  );
}
