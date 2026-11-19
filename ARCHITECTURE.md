# Architecture

## Overview

```
Browser / installed PWA
   │  HTTPS (Vercel)
   ▼
Next.js 16 (App Router, TypeScript, Tailwind)  ── web/
   │  proxy.ts: session refresh + access gate (UX layer)
   │  Server Components / Server Actions: query as the signed-in user
   ▼
Supabase
   ├─ Auth (Google OAuth only; before-user-created hook = allowlist)
   ├─ PostgreSQL (Row Level Security on every table)
   └─ Realtime  (live message delivery; the owner enables it for `messages`; polling is the fallback)
Local-only (not deployed)
   └─ knowledge/  extracted book text + indexes (copyright; see MATERIALS_INVENTORY.md)
```

## Decisions

| Area | Decision | Why |
|---|---|---|
| Framework | Next.js 16.4 App Router, TypeScript | Server rendering for per-user pages; first-class route handlers for OAuth |
| Styling | Tailwind CSS v4 with CSS-variable tokens | Dark Neo tokens in one place, light theme supported |
| Auth | Supabase Auth, Google only | Free; no password handling in the app |
| Access model | Allowlist table + `before-user-created` hook + RLS `is_member()` | Unapproved people cannot even create an account; RLS still protects data if the UI gate is bypassed |
| Data access | Anon/publishable key in the browser and server; RLS enforces rules | Keeps the service-role key out of the app entirely |
| Route gating | `src/proxy.ts` | Next 16 renamed middleware to proxy; used only for redirects, never as the security boundary |
| Rendering | `cacheComponents: true` with a request-time `RequestTime` boundary | Every page is per-user; nothing is prerendered with learner data |
| PWA | Manifest + minimal service worker | Installable; caches only the shell, icons and offline page, never authenticated HTML or API responses (shared devices) |
| Curriculum | Data (`curriculum/programme_180.json` → migration 0002), not components | Matches the requirement to keep the 180-day structure out of the UI code |
| Source material | Book text kept local and gitignored; app stores page references only | Commercial textbooks; avoids redistributing copyrighted text |
| Messages | Server actions write; Supabase Realtime `postgres_changes` pushes inserts; the page polls every 5 s while realtime is down (30 s once it is up) and shows which mode it is in | Works before the owner enables realtime; the status line confirms when it does |
| Calls | One-to-one WebRTC audio; signalling rows in `room_signals` polled once a second and deleted once read; **STUN only, no TURN** | A TURN relay can cost money and needs the owner's approval. Calls are not recorded |
| AI (planned) | Provider interface; disabled unless configured | No mandatory paid API |

## Security model

1. **Authentication**: Google sign-in through Supabase. Callback at `/auth/callback` exchanges the code. Sessions are HTTP-only cookies managed by `@supabase/ssr`.
2. **Membership**: `public.is_member()` checks that the JWT email is in `allowed_emails` and not revoked. Every policy calls it.
3. **Isolation**: learner-owned tables use `user_id = auth.uid()`. Friends see only the `friend_cards` view, which exposes only fields the owner has chosen to share.
4. **Blocks**: `is_blocked_between()` stops new requests in either direction. Blocked pairs lose card access.
5. **Admin**: administrators manage `allowed_emails` through the service role on the server. No policy grants administrators read access to private writing, recordings or messages.
6. **Client secrets**: only `NEXT_PUBLIC_*` values reach the browser. `SUPABASE_SERVICE_ROLE_KEY` is listed in `.env.example` as server-only and is not referenced by the app.
7. **Verified**: `tools/test_rls.py` (28 checks, real PostgreSQL) covers membership, isolation, anonymous access, the auth hook, friendships, shared cards, blocks and private writing. It simulates Supabase's `auth` schema, so the live project still needs the same checks (see PROJECT_STATUS.md).

## Free-tier constraints

- **Supabase free**: a project pauses after a period of inactivity. Database and storage quotas apply. Realtime connection and message limits apply.
- **Vercel Hobby**: intended for personal, non-commercial use. Bandwidth and function limits apply.
- **TURN**: STUN servers only help peers find each other; they do not relay audio. Networks that block direct peer-to-peer traffic (office, school or hotel Wi-Fi, some mobile carrier NAT, many VPNs) will fail. The rooms page, the call card and the failure message all say so and suggest another network. Adding TURN (`TURN_URL`, `TURN_USERNAME`, `TURN_CREDENTIAL`) is an owner decision because relays can cost money.
- **AI**: off by default. Any paid call requires explicit configuration.

## Folder layout

```
ielts-6-8/
  *.md                     planning and status documents
  curriculum/              programme_180.json (generated)
  knowledge/               local-only source index (extracted/ is gitignored)
  supabase/migrations/     0001_init.sql (schema + RLS), 0002_seed_curriculum.sql
  supabase/seed_admin.template.sql
  tools/                   generators and tests (test_rls.py)
  web/                     Next.js application
    src/proxy.ts           session refresh + access gate
    src/app/               routes: login, auth, dashboard, programme, profile, (sections)
    src/components/        shell, PWA registration, request-time boundary
    src/lib/               env, Supabase clients, nav, programme helpers
    public/                manifest, service worker, icons
```
