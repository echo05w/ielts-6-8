import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("display_name")
    .eq("id", user.id)
    .maybeSingle();

  return (
    <AppShell
      displayName={profile?.display_name || user.email || "Learner"}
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
