import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AdminMembers } from "./admin-members";

export const metadata: Metadata = { title: "Administration" };

type Overview = {
  approved_members: number;
  revoked_members: number;
  learner_profiles: number;
  active_learners_7d: number;
  completed_activities_7d: number;
  submitted_writing_7d: number;
  friendships_accepted: number;
  messages_7d: number;
};

export default async function AdminPage() {
  const supabase = await createClient();

  const { data: overview, error } = await supabase.rpc("admin_overview");
  // Non-administrators get "not found" rather than learning that an admin area exists.
  if (error || !overview) notFound();

  const { data: members } = await supabase.rpc("admin_list_members");
  const o = overview as Overview;

  const stats: { label: string; value: number }[] = [
    { label: "Approved members", value: o.approved_members },
    { label: "Revoked", value: o.revoked_members },
    { label: "Active learners (7 days)", value: o.active_learners_7d },
    { label: "Completed activities (7 days)", value: o.completed_activities_7d },
    { label: "Writing submitted (7 days)", value: o.submitted_writing_7d },
    { label: "Accepted friendships", value: o.friendships_accepted },
    { label: "Messages (7 days)", value: o.messages_7d },
  ];

  return (
    <div className="space-y-8">
      <header>
        <p className="eyebrow">Administration</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">Overview</h1>
        <p className="mt-3 max-w-2xl text-[var(--text-muted)]">
          Totals only. Writing, messages, recordings and individual learning records are not shown here.
        </p>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="card p-5">
            <p className="eyebrow">{s.label}</p>
            <p className="mt-2 text-2xl font-semibold tracking-tight">{s.value}</p>
          </div>
        ))}
      </section>

      <AdminMembers members={(members ?? []) as { email: string; note: string | null; approved: boolean; added_at: string }[]} />
    </div>
  );
}
