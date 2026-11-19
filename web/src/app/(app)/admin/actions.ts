"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type ActionResult = { ok: boolean; message: string };

/** Approves or revokes a member email. The database rejects non-administrators. */
export async function setMemberApproval(email: string, approved: boolean): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_member", { p_email: email, p_approved: approved });
  if (error) return { ok: false, message: "Not allowed, or the email is not valid." };
  revalidatePath("/admin");
  return { ok: true, message: approved ? "Member approved." : "Access revoked." };
}
