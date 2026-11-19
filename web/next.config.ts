import type { NextConfig } from "next";

/**
 * Baseline security headers. Vercel adds HSTS on its domains automatically.
 * No Content-Security-Policy yet: Next inlines bootstrap scripts, so a strict CSP needs nonces and
 * testing against Supabase/Google sign-in; see DEPLOYMENT.md.
 */
const SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Same-origin framing only (no other site may embed the app).
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  // Microphone is needed for speaking rooms; nothing else.
  { key: "Permissions-Policy", value: "microphone=(self), camera=(), geolocation=(), payment=(), usb=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: SECURITY_HEADERS },
      // The service worker must always be revalidated so updates reach installed apps.
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }] },
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
  // Dev-only badge: keep it off the mobile bottom navigation.
  devIndicators: { position: "top-right" },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
