import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { ProfileForm } from "./profile-form";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: profile }, { data: programme }] = await Promise.all([
    supabase
      .from("user_profiles")
      .select("display_name, username, bio, target_band")
      .eq("id", user!.id)
      .single(),
    supabase.from("user_programmes").select("start_date").eq("user_id", user!.id).single(),
  ]);

  return (
    <div className="space-y-8">
      <header>
        <p className="eyebrow">Account</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">Profile</h1>
        <p className="mt-3 text-sm text-[var(--text-muted)]">
          Signed in as {user?.email}. Your email is private and is never shown to friends.
        </p>
      </header>
      <ProfileForm
        initial={{
          display_name: profile?.display_name ?? "",
          username: profile?.username ?? "",
          bio: profile?.bio ?? "",
          target_band: Number(profile?.target_band ?? 8),
          programme_start: programme?.start_date ?? "",
        }}
      />
    </div>
  );
}
