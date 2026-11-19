# Project Status

Last updated: 17 Nov 2026.

**Not deployed.** No public URL exists yet. Deployment needs accounts only the owner can create (see Blockers).

## Summary

| Area | Status |
|---|---|
| Materials inspection and inventory | Done |
| Extracted knowledge base and unit index | Done (automated; page ranges need spot-checking) |
| 180-day curriculum data | Done (generated; 112 unit, 54 revision, 8 review, 5 mock, 1 readiness day) |
| Database schema, RLS and access gate | Done and tested locally (28/28). **Not applied to a live Supabase project.** |
| Next.js app shell, design system, auth routes | Done. Builds. **Not run against a live Supabase project.** |
| Dashboard (real data) | Done. Shows nothing until a start date is set. |
| Programme overview and day page | Done. Activities cannot be completed yet. |
| Profile (username, bio, target band, start date) | Done. Saves to the database through RLS. |
| PWA manifest, icons, service worker, offline page | Done. **Install and offline behaviour not tested in a browser.** |
| Listening, Reading, Writing, Speaking, Vocabulary workspaces | **Not built** (shown as "coming soon") |
| Progress, adaptive engine, diagnostics | Not built |
| Friends, messages, leaderboard, achievements | Not built (schema for friends is in place) |
| Speaking rooms, WebRTC calls | Not built |
| AI assistant and AI assessment | Not built (optional by design) |
| Admin dashboard | Not built (admin bootstrap SQL template exists) |
| Deployment (Vercel), Google OAuth, Supabase project | **Blocked on owner accounts** |

## Milestones

### Milestone 1: Discovery and planning, done
- [x] Inspected Downloads; identified four Mindset for IELTS PDFs from 17 Nov 2026, 09:17–09:18 (`MATERIALS_INVENTORY.md`).
- [x] Extracted all text (766 pages, real text layer, no OCR). Kept originals untouched.
- [x] Built unit and skill page index for Levels 1–3 (`knowledge/index/units.json`).
- [x] Curriculum architecture and 180-day plan (`CURRICULUM_PLAN.md`, `curriculum/programme_180.json`).
- [x] Database design (`DATABASE_DESIGN.md`) and architecture (`ARCHITECTURE.md`).

### Milestone 2: Foundation, mostly done
- [x] Next.js 16, TypeScript, Tailwind, Dark Neo tokens.
- [x] Supabase Auth code (Google sign-in, callback, sign-out), access gate, not-approved page.
- [x] Allowlist: `allowed_emails`, `is_member()`, `before-user-created` hook (SQL).
- [x] Migrations 0001 (schema, RLS) and 0002 (curriculum seed). Parsed with pglast; RLS tested on PostgreSQL.
- [x] Responsive navigation: sidebar on desktop, bottom bar on mobile.
- [ ] Live Supabase project, migrations applied, hook registered.
- [ ] Google OAuth configured in Google Cloud and Supabase.

### Milestone 3: Daily learning, partly done
- [x] Daily dashboard, programme overview, day page with activity status.
- [x] Activity start (in_progress) and explicit completion (migration 0003 + actions).
- [x] Writing workspace: autosave drafts, word count against IELTS minimum, time on task, submit, submitted history. Authored prompts only.
- [x] Speaking: Part 2 cue card, 1 + 2 minute timers, completion as self-report. Authored prompts only.
- [ ] Listening and Reading: no content loaded, so no completion is possible.
- [ ] Vocabulary (spaced repetition): no vocabulary set yet.

### Milestone 4: Progress and adaptation, not started
### Milestone 5: Community (friends, messages, leaderboard, achievements), not started
### Milestone 6: Speaking rooms and calls, not started
### Milestone 7: AI features (optional), not started
### Milestone 8: Testing, partly done
- [x] RLS and migrations: `tools/test_rls.py` (28 checks, pass).
- [x] TypeScript check and production build pass.
- [x] Unauthenticated routing: protected routes redirect to `/login` (307); public pages return 200.
- [ ] Google sign-in end to end.
- [ ] Access restriction with a real unapproved Google account.
- [ ] Mobile layout visually checked on a phone-width viewport. Attempted in Chrome (Browser 1): page navigation worked, but screenshots timed out, so not verified.
- [ ] PWA install and offline checks.
### Milestone 9: Production deployment, not done

## Verified

| Check | Result | How |
|---|---|---|
| TypeScript | Pass | `npx tsc --noEmit` |
| Production build | Pass | `npx next build` (Next 16.4.6) |
| SQL parses | Pass | `pglast` on 0001 and 0002 |
| RLS, isolation, membership, hook, friendships, blocks, private writing | 28 / 28 pass | `python -I tools/test_rls.py` against embedded PostgreSQL |
| Unauthenticated routes | As expected | Built server on port 3100: `/dashboard`, `/programme`, `/listening` → 307; `/login`, `/offline`, `/not-approved`, manifest, icons, `sw.js` → 200 |

## Not verified

- Anything that needs the live Supabase service: sign-in, the auth hook, the `handle_new_member` trigger on real `auth.users`, Supabase's own RLS behaviour, real JWT claims.
- Any visual layout (desktop or mobile). The build passes, but no screenshot has been reviewed.
- PWA installation prompt, service worker caching in a real browser.

## Blockers (owner action required)

1. **Supabase project (free).** Create one at supabase.com. Then:
   - Copy the project URL and anon/publishable key into `web/.env.local` (see `web/.env.example`).
   - Run `supabase/migrations/0001_init.sql`, then `0002_seed_curriculum.sql` in the SQL editor.
   - Edit `supabase/seed_admin.template.sql` with your admin email (lower case), run it, and sign in once with that Google account.
2. **Auth hook.** Supabase → Authentication → Hooks → *Before user created* → `public.hook_before_user_created`. This stops anyone outside the allowlist from creating an account.
3. **Google sign-in (free).** Google Cloud Console → OAuth client (Web). Redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`. Paste the client ID and secret into Supabase → Authentication → Providers → Google. Enable the provider.
4. **Supabase redirect URLs.** Add `http://localhost:3000/auth/callback` and the Vercel URL `https://<your-app>.vercel.app/auth/callback`. Set the Site URL to the Vercel URL.
5. **Hosting (free).** A Vercel Hobby account, and a GitHub repository (or Vercel CLI deploy). Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in Vercel project settings. Vercel Hobby is for personal, non-commercial use.
6. **Copyright decision.** The Mindset books are commercial. The plan keeps book text out of the deployed app and out of the repository. Confirm this approach before going further.
7. **Audio.** Listening exercises can play only audio you provide. No recordings were found in the downloads.

## Decisions taken without asking

- Target path for the app: `C:\Users\hasan.soliyev\ielts-6-8`.
- Node 26 LTS installed as a portable zip under `tools\node`, not system-wide (the MSI installer was waiting on an administrator prompt).
- The four Mindset books (Foundation, Levels 1–3) are the course source. The Solutions general-English books were excluded.
- Levels 2 and 3 carry the 180 days; Level 1 is for review; Foundation is reference only.
- Citations use PDF page indices, not printed folio numbers (not yet verified against the printed numbers).
- Unit 5 titles came from the contents pages (OCR read them as "OS").
- Auth uses `proxy.ts` (Next 16) for redirects; RLS is the security boundary.
- Every page is request-time rendered (`cacheComponents` requires it).
- Service worker caches no authenticated content.
- Friend cards come from a view that filters on `is_member()` and friendship, not from direct table reads.

## Known gaps

- Git is not installed, so the project is not under version control yet. Install Git and run `git init` before the first commit.
- Vocabulary items not yet extracted or reviewed. No vocabulary is shown.
- Some units (for example Level 2 Unit 1) have no Listening pages in the parser's output. The fallback needs implementing in the curriculum loader.
- Day timing uses the server's calendar date, not the learner's time zone.
- Mock exams and full-length papers do not exist yet. Any that are added must be labelled as supplementary.
- The `hook_before_user_created` function has not been run against Supabase's real auth service.

## Next steps (in order)

1. Owner completes blockers 1–4 (about 20 minutes on free accounts).
2. Verify sign-in with an approved Google account, then with an unapproved one.
3. Milestone 3: activity workspace with explicit completion; Listening, Reading, Writing first.
4. Deploy to Vercel and test from a separate browser session and a phone.


## Update: 19 Nov 2026 (build round 2)

Built and committed (migrations 0004–0008 must be applied in order in the Supabase SQL editor):
- Reading: three authored passages, scored on the server, objective score saved on submit.
- Vocabulary: five authored words per day, per-word learned/difficult status, completion gate.
- Friends: search by username or invitation code, requests, accept/decline/cancel, remove, block/unblock. Rules enforced by a database trigger (migration 0005).
- Progress page from saved activity only.
- Leaderboard: friends-only, opt-in, aggregate counts only (migration 0006). Achievements derived from saved activity.
- Messaging between accepted, unblocked friends with read markers; polling every 5 seconds (migration 0007).
- Administrator overview and member approval at /admin (migration 0008). Admin is not linked from the menu and is hidden from non-admins.

Database checks: 79 of 79 pass (tools/test_rls.py).
Production build and TypeScript check pass.

Not built: speaking rooms and audio calls (WebRTC signalling), listening (no audio available), realtime message delivery (polling for now), sharing achievements with friends, AI features.

Not verified in a browser: the new screens (friends, progress, leaderboard, messages, admin).

## Update: build round 3

Built and committed (apply migrations 0004–0009 in order in the Supabase SQL editor):
- Speaking rooms (migration 0009): create a room, invite an accepted friend, one-to-one audio call via WebRTC. Signalling rows are deleted once read. Calls are not recorded. STUN only; no TURN relay, so some networks will fail to connect and the page says so.
- Settings page: opt-in switch to share achievements with accepted friends (off by default). The friend-facing achievements view is NOT built yet; the data function exists (friend_achievements).
- Database checks: 89 of 89 pass (tools/test_rls.py).
- Production build and TypeScript check pass.

Still not built:
- Listening module (needs user-supplied audio; none is included).
- Live message delivery (polling every 5 seconds for now).
- Friend achievements view; writing an achievement row when a milestone is reached.
- TURN relay server (needed for calls on strict networks).
- AI features.
- Vercel deployment and PWA testing on a device.

Not verified in a browser: all new screens, and the live audio call (needs two real accounts and two devices).
