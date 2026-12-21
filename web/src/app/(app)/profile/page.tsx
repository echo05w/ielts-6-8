import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { loadDailyHours } from "@/lib/programme";
import { DailyTimeChoice } from "@/components/daily-time-choice";
import { ProfileForm } from "./profile-form";
import { AvatarEditor } from "./avatar-editor";
import { PrivacyToggles } from "./privacy-toggles";
import { TelegramCard } from "./telegram-card";
import type { PrivacyValues } from "./privacy-fields";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: profile }, { data: programme }, privacyNew, privacyOld] = await Promise.all([
    supabase
      .from("user_profiles")
      .select("display_name, username, bio, target_band, avatar_url")
      .eq("id", user!.id)
      .single(),
    supabase.from("user_programmes").select("start_date").eq("user_id", user!.id).single(),
    supabase
      .from("user_privacy_settings")
      .select("share_display_name, share_username, share_streak, share_programme_day, share_target_band")
      .eq("user_id", user!.id)
      .maybeSingle(),
    // Fallback while migration 0012 (name/username columns) is not applied.
    supabase
      .from("user_privacy_settings")
      .select("share_streak, share_programme_day, share_target_band")
      .eq("user_id", user!.id)
      .maybeSingle(),
  ]);
  const { data: tgLink } = await supabase.from("telegram_links").select("chat_id").eq("user_id", user!.id).maybeSingle();
  const telegramLinked = Boolean(tgLink);
  const dailyHours = await loadDailyHours(supabase, user!.id);
  const available = !privacyNew.error;
  const p = (available ? privacyNew.data : privacyOld.data) as Partial<PrivacyValues> | null;
  const privacy: PrivacyValues = {
    share_display_name: p?.share_display_name ?? true,
    share_username: p?.share_username ?? true,
    share_streak: p?.share_streak ?? false,
    share_programme_day: p?.share_programme_day ?? false,
    share_target_band: p?.share_target_band ?? false,
  };

  return (
    <div className="space-y-8">
      <header>
        <p className="eyebrow">Account</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">Profile</h1>
        <p className="mt-3 text-sm text-[var(--text-muted)]">
          Signed in as {user?.email}. Your email is private and is never shown to friends.
        </p>
      </header>
      <AvatarEditor current={profile?.avatar_url ?? null} name={profile?.display_name || user?.email || "You"} />

      <DailyTimeChoice current={dailyHours} />

      <ProfileForm
        initial={{
          display_name: profile?.display_name ?? "",
          username: profile?.username ?? "",
          bio: profile?.bio ?? "",
          target_band: Number(profile?.target_band ?? 8),
          programme_start: programme?.start_date ?? "",
        }}
      />

      <section className="card space-y-3 p-5 md:p-6" aria-labelledby="privacy-heading">
        <div>
          <h2 id="privacy-heading" className="text-lg font-semibold">What friends see</h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Only accepted friends see shared details. Your email, writing, messages, recordings and estimated band are
            never shown. Achievements and the leaderboard have their own switches in Settings and Leaderboard.
          </p>
        </div>
        <PrivacyToggles initial={privacy} available={available} />
      </section>

      <section className="card space-y-3 p-5 md:p-6" aria-labelledby="backup-heading">
        <div>
          <h2 id="backup-heading" className="text-lg font-semibold">Backup</h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Download all your progress, essays, mistakes and mock results as one file. It contains your essays, so keep it private.
          </p>
        </div>
        <a href="/api/export" download className="btn-ghost inline-block text-sm">
          Download my data
        </a>
      </section>

      <section className="card space-y-3 p-5 md:p-6" aria-labelledby="telegram-heading">
        <div>
          <h2 id="telegram-heading" className="text-lg font-semibold">Telegram bot</h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Practise reading, listening, vocabulary, writing and speaking in a Telegram chat. Progress is shared with this
            website. Only this chat is linked; the bot never sees your email.
          </p>
        </div>
        <TelegramCard linked={telegramLinked} botUsername={process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME ?? "ielts_6to8_coach_bot"} />
      </section>
    </div>
  );
}
