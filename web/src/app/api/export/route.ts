import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Downloads everything the signed-in learner owns as one JSON file (progress, essays, mistakes, mock results...).
 * Uses the learner's own session, so row-level security guarantees only their rows are returned.
 */
const TABLES: { table: string; key: string }[] = [
  { table: "user_profiles", key: "id" },
  { table: "user_programmes", key: "user_id" },
  { table: "activity_completions", key: "user_id" },
  { table: "writing_submissions", key: "user_id" },
  { table: "user_vocabulary", key: "user_id" },
  { table: "mistakes", key: "user_id" },
  { table: "mock_attempts", key: "user_id" },
  { table: "diagnostic_attempts", key: "user_id" },
  { table: "ai_feedback", key: "user_id" },
  { table: "user_achievements", key: "user_id" },
];

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return new NextResponse("Please sign in.", { status: 401 });

  const data: Record<string, unknown> = {};
  const skipped: string[] = [];
  for (const t of TABLES) {
    const { data: rows, error } = await supabase.from(t.table).select("*").eq(t.key, user.id).limit(10000);
    if (error) skipped.push(t.table);
    else data[t.table] = rows;
  }

  const body = JSON.stringify(
    { exported_at: new Date().toISOString(), note: "Your IELTS 6→8 data. Keep this file private: it contains your essays.", skipped_tables: skipped, data },
    null,
    2,
  );
  const stamp = new Date().toISOString().slice(0, 10);
  return new NextResponse(body, {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="ielts-6-8-backup-${stamp}.json"`,
      "cache-control": "no-store",
    },
  });
}
