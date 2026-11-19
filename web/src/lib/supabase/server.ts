import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { publicEnv } from "@/lib/env";

/**
 * Server client bound to the signed-in user's cookies.
 * Queries run as the user, so Row Level Security applies.
 * Never use the service-role key in this file.
 */
export async function createClient() {
  // Supabase auth reads the clock (Date.now) to check token expiry. Under Cache Components
  // that must happen at request time, so stop prerendering here (dev "Blocking Route" insight).
  await connection();
  const cookieStore = await cookies();
  return createServerClient(publicEnv.supabaseUrl, publicEnv.supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Called from a Server Component: cookies are refreshed by proxy.ts instead.
        }
      },
    },
  });
}
