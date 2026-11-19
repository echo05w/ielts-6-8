import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { ShareToggle } from "./share-toggle";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: settings } = await supabase
    .from("user_privacy_settings")
    .select("share_achievements")
    .eq("user_id", user!.id)
    .maybeSingle();

  return (
    <div className="space-y-8">
      <header>
        <p className="eyebrow">Account</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">Settings</h1>
      </header>

      <section className="card space-y-4 p-5 md:p-6">
        <h2 className="text-lg font-semibold">Privacy</h2>
        <ShareToggle initial={settings?.share_achievements ?? false} />
        <p className="text-xs text-[var(--text-faint)]">
          Off by default. When on, only accepted friends can see your achievement names and dates. Your writing, messages
          and call content are never shared.
        </p>
      </section>
    </div>
  );
}
