import { createClient } from "@supabase/supabase-js";

/**
 * Service-role client for the Telegram webhook, which has no browser session.
 * It bypasses RLS, so every query in lib/telegram must filter by the linked user_id itself.
 * Needs SUPABASE_SERVICE_ROLE_KEY (server only, never NEXT_PUBLIC_).
 */
export function adminConfigured(): boolean {
  return Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.NEXT_PUBLIC_SUPABASE_URL);
}

export function createAdminClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
