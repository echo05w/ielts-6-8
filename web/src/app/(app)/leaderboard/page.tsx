import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { achievements } from "@/lib/achievements";
import { LeaderboardControls } from "./leaderboard-controls";

export const metadata: Metadata = { title: "Leaderboard" };

type Board = {
  user_id: string;
  display_name: string;
  username: string | null;
  is_me: boolean;
  active_days_7: number;
  sessions_completed: number;
  full_days: number;
  words_learned: number;
};

const CATEGORIES: { key: keyof Board; label: string; hint: string }[] = [
  { key: "active_days_7", label: "Consistency (last 7 days)", hint: "Days with any completed activity" },
  { key: "sessions_completed", label: "Completed sessions", hint: "Activities completed in total" },
  { key: "full_days", label: "Full days", hint: "Days with all five activities completed" },
  { key: "words_learned", label: "Words learned", hint: "Vocabulary marked as learned" },
];

export default async function LeaderboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: board }, { data: settings }, { data: completed }, { data: writing }, { data: vocab }] = await Promise.all([
    supabase.rpc("friend_leaderboard"),
    supabase.from("user_privacy_settings").select("leaderboard_opt_in").eq("user_id", user!.id).single(),
    supabase
      .from("activity_completions")
      .select("day_number, activity, completed_at")
      .eq("user_id", user!.id)
      .eq("status", "completed"),
    supabase.from("writing_submissions").select("id").eq("user_id", user!.id).eq("status", "submitted"),
    supabase.from("user_vocabulary").select("status").eq("user_id", user!.id).eq("status", "learned"),
  ]);

  const rows = (board ?? []) as Board[];
  const optedIn = settings?.leaderboard_opt_in ?? false;

  // Achievements from your own saved activity.
  const byDay = new Map<number, Set<string>>();
  for (const c of completed ?? []) {
    if (!byDay.has(c.day_number)) byDay.set(c.day_number, new Set());
    byDay.get(c.day_number)!.add(c.activity);
  }
  const fullDays = [...byDay.values()].filter((s) => ["listening", "reading", "writing", "speaking", "vocabulary"].every((a) => s.has(a))).length;
  const earned = achievements({
    completedDays: (completed ?? [])
      .filter((c) => c.completed_at)
      .map((c) => ({ day: c.day_number, at: new Date(c.completed_at as string), activity: c.activity })),
    fullDays,
    readingCompleted: (completed ?? []).filter((c) => c.activity === "reading").length,
    writingSubmitted: (writing ?? []).length,
    speakingCompleted: (completed ?? []).filter((c) => c.activity === "speaking").length,
    wordsLearned: (vocab ?? []).length,
    now: new Date(),
  });

  // Store earned achievements once so friends can see them when sharing is on.
  const toStore = earned.filter((a) => a.earned).map((a) => ({ user_id: user!.id, achievement_id: a.id }));
  if (toStore.length > 0) {
    await supabase.from("user_achievements").upsert(toStore, { onConflict: "user_id,achievement_id", ignoreDuplicates: true });
  }

  const [{ data: sharedRaw }, { data: friendList }] = await Promise.all([
    supabase.rpc("friend_achievements"),
    supabase.rpc("my_friendships"),
  ]);
  const friendNames = new Map<string, string>();
  for (const f of (friendList ?? []) as { other_id: string; other_display_name: string; status: string }[]) {
    if (f.status === "accepted") friendNames.set(f.other_id, f.other_display_name);
  }
  const sharedByFriend = new Map<string, string[]>();
  for (const row of (sharedRaw ?? []) as { user_id: string; achievement_id: string }[]) {
    if (!sharedByFriend.has(row.user_id)) sharedByFriend.set(row.user_id, []);
    sharedByFriend.get(row.user_id)!.push(row.achievement_id);
  }
  const titles = new Map(earned.map((a) => [a.id, a.title]));

  return (
    <div className="space-y-8">
      <header>
        <p className="eyebrow">Community</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">Leaderboard</h1>
        <p className="mt-3 max-w-2xl text-[var(--text-muted)]">
          Friends who opt in are ranked by study habits. Estimated IELTS bands are never used for ranking.
        </p>
      </header>

      <LeaderboardControls optedIn={optedIn} />

      {rows.length === 0 ? (
        <section className="card p-5 text-sm text-[var(--text-muted)]">
          Nobody is on the leaderboard yet. Friends appear here once they opt in.
        </section>
      ) : (
        CATEGORIES.map((cat) => {
          const sorted = [...rows].sort((a, b) => Number(b[cat.key]) - Number(a[cat.key]));
          return (
            <section key={cat.key} className="card p-5 md:p-6">
              <h2 className="text-lg font-semibold">{cat.label}</h2>
              <p className="text-xs text-[var(--text-faint)]">{cat.hint}</p>
              <ol className="mt-4 divide-y divide-[var(--border)]">
                {sorted.map((r, i) => (
                  <li key={r.user_id} className="flex items-center justify-between py-2.5 text-sm">
                    <span>
                      <span className="mr-3 inline-block w-6 text-[var(--text-faint)]">{i + 1}</span>
                      {r.display_name}
                      {r.is_me ? <span className="ml-2 text-xs text-[var(--accent)]">you</span> : null}
                    </span>
                    <span className="font-medium">{String(r[cat.key])}</span>
                  </li>
                ))}
              </ol>
            </section>
          );
        })
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Friends&apos; achievements</h2>
        <p className="text-xs text-[var(--text-faint)]">Only friends who chose to share their achievements appear here.</p>
        {sharedByFriend.size === 0 ? (
          <p className="card p-4 text-sm text-[var(--text-muted)]">No shared achievements yet.</p>
        ) : null}
        {[...sharedByFriend.entries()].map(([id, ids]) => (
          <div key={id} className="card p-4">
            <p className="font-medium">{friendNames.get(id) ?? "Friend"}</p>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              {ids.map((a) => titles.get(a) ?? a).join(" · ")}
            </p>
          </div>
        ))}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Your achievements</h2>
        <p className="text-xs text-[var(--text-faint)]">Awarded automatically from your saved activity. Friends see these only if you turn sharing on in Settings.</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {earned.map((a) => (
            <div key={a.id} className={`card p-4 ${a.earned ? "" : "opacity-60"}`}>
              <p className="font-medium">
                {a.earned ? "✓ " : ""}
                {a.title}
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">{a.rule}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
