import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  // Learner pages depend on today's date: render them at request time only.
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("display_name, avatar_url")
    .eq("id", user.id)
    .maybeSingle();

  return (
    <AppShell
      displayName={profile?.display_name || user.email || "Learner"}
      avatar={profile?.avatar_url ?? null}
      signOut={
        <form action="/auth/signout" method="post">
          <button type="submit" className="btn-ghost w-full text-sm">
            Sign out
          </button>
        </form>
      }
    >
      {children}
    </AppShell>
  );
}
