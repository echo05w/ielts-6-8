import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { loadDayProgress } from "@/lib/programme";

/** Sends the learner to today's listening set (or to the programme if no start date). Same as /reading. */
export default async function ListeningIndex() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data } = await supabase.from("user_programmes").select("start_date").eq("user_id", user!.id).single();
  const day = (await loadDayProgress(supabase, user!.id, data?.start_date ?? null)).day;
  redirect(day ? `/programme/${day}/listening` : "/programme");
}
