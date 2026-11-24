import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { FriendsClient, type FriendRow, type CardRow } from "./friends-client";

export const metadata: Metadata = { title: "Friends" };

export default async function FriendsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: rows }, { data: me }] = await Promise.all([
    supabase.rpc("my_friendships"),
    supabase.from("user_profiles").select("invitation_code, username").eq("id", user!.id).single(),
  ]);

  const friendships = (rows ?? []) as FriendRow[];
  const acceptedIds = friendships.filter((f) => f.status === "accepted").map((f) => f.other_id);

  // Shared fields only: friend_cards applies each friend's privacy settings.
  let cards: CardRow[] = [];
  if (acceptedIds.length > 0) {
    const withStreak = await supabase
      .from("friend_cards")
      .select("user_id, avatar_url, target_band, programme_day, study_streak")
      .in("user_id", acceptedIds);
    if (!withStreak.error) {
      cards = (withStreak.data ?? []) as CardRow[];
    } else {
      // Before migration 0012 the view has no study_streak column.
      const { data } = await supabase
        .from("friend_cards")
        .select("user_id, avatar_url, target_band, programme_day")
        .in("user_id", acceptedIds);
      cards = (data ?? []) as CardRow[];
    }
  }

  return (
    <div className="space-y-8">
      <header>
        <p className="eyebrow">Community</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">Friends</h1>
        <p className="mt-3 max-w-2xl text-[var(--text-muted)]">
          Friends can see only the details you choose to share on your Profile (“What friends see”). Messages, writing, recordings and
          feedback are never shared here.
        </p>
      </header>

      <FriendsClient
        friendships={friendships}
        cards={cards}
        myCode={me?.invitation_code ?? ""}
        myUsername={me?.username ?? null}
      />
    </div>
  );
}
