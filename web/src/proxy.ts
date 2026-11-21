import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { publicEnv } from "@/lib/env";

/**
 * Access gate (UX layer). Real authorisation is enforced by Row Level Security:
 * every table policy calls public.is_member(), so a bypassed proxy still sees no data.
 */
const PUBLIC_PATHS = ["/login", "/not-approved", "/offline"];

function isPublic(pathname: string) {
  // /api/telegram/* have no browser session; each route checks its own secret header.
  return PUBLIC_PATHS.includes(pathname) || pathname.startsWith("/auth/") || pathname.startsWith("/api/telegram/");
}

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    publicEnv.supabaseUrl,
    publicEnv.supabaseAnonKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  if (!user) {
    if (isPublic(pathname)) return response;
    return redirectTo(request, "/login");
  }

  if (pathname === "/login") return redirectTo(request, "/dashboard");

  if (isPublic(pathname)) return response;

  const { data: member } = await supabase.rpc("is_member");
  if (!member) return redirectTo(request, "/not-approved");

  return response;
}

function redirectTo(request: NextRequest, path: string) {
  const url = request.nextUrl.clone();
  url.pathname = path;
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icons/|manifest.webmanifest|sw.js|.*\\.(?:png|svg|ico|webp|jpg)$).*)",
  ],
};
