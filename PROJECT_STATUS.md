# Project Status

Last updated: 19 Nov 2026 (after handoff tasks A, C–G, I and J).

**Deployed 19 Nov 2026: https://ielts-6-8.vercel.app** (Vercel Hobby, project `ielts-6-8`, root `web`, from the
private GitHub repo `echo05w/ielts-6-8`, branch `main`). Supabase Site URL is the production URL; redirect URLs cover
production, Vercel previews (`https://ielts-6-8-*-echos-projects-21e6ac68.vercel.app/auth/callback`) and localhost.
Google sign-in works end to end on production; 23 routes, the MP3s and the security headers were checked there.

## Day progression (changed 21 Dec 2026)

- A day is finished only when its focus skill, speaking and vocabulary are all completed. It waits until then.
- A learner who missed days works through them in order; each opens as soon as the one before is finished. Later days are locked (pages and server actions), finished days stay open for review.
- Nobody runs ahead of the calendar: after finishing today's day, the next opens tomorrow.
- Each learner chooses **1 hour or 2 hours a day** (dashboard card, day page, Profile, and `/plan` in the Telegram bot). Until they choose, the 2-hour plan is used and they are asked. Both plans have the same three activities (focus skill, speaking, vocabulary), so a day is finished the same way: 2 hours = 55 + 45 + 20 min, 1 hour = 30 + 20 + 10 min, each with its own step plan.
- **Owner step:** run `supabase/migrations/0021_daily_hours.sql` once in the Supabase SQL editor (adds `user_programmes.daily_hours`). Until then the app works as before and the choice shows a "migration not applied" message. Then open `/api/telegram/setup` once so the bot's command menu shows `/plan`.
- `user_programmes.current_day` (shown to friends) is now kept in step after each completion.
- Telegram bot: same rule for /today, the activity commands and the morning/evening reminders; new `/extra`.
- Not verified live: needs a real sign-in. Rules covered by scenario tests on the pure function; `tsc` and `eslint` clean. 0021 checked on a throwaway PostgreSQL (accepts 1, 2, null; rejects 3); the full `test_rls.py` could not run in the sandbox (pgserver unavailable), so run it locally.

## Summary

| Area | Status |
|---|---|
| Materials inventory, extracted knowledge base, unit index | Done (automated; page ranges need spot-checking) |
| 180-day curriculum data | Done (generated; 112 unit, 54 revision, 8 review, 5 mock, 1 readiness day) |
| Database schema and RLS, migrations 0001–0012 | Done; **124 / 124** checks pass locally. **Applied to the live project on 19 Nov** (17 tables, all with RLS; `messages` in `supabase_realtime`) |
| App shell, design system, navigation (desktop sidebar, mobile bar with "More" sheet), light and dark themes | Done; checked at phone and desktop width in a desktop browser |
| Dashboard, programme overview, day page with explicit completion | Done |
| Reading | Done: 30 original passages, 150 questions, server scoring |
| Listening | Done: 34 original scripts (3 + 31 added 21 Nov), server scoring, transcript after submit. Audio is a **placeholder** (Windows "Zira" voice, `tools/audio/`); replace with better recordings |
| Writing | Done: 60 prompts (30 per task), drafts, submit, history, automated checks (not a band) |
| Speaking | Done: 30 cue cards with Part 3, 30 Part 1 sets, timers, self-reported completion. No recording |
| Vocabulary | Done: 104 words, five a day, learned/difficult status. No spaced repetition |
| Diagnostic and estimated band range | Done (migration 0011), with placeholder listening audio |
| Progress | Done, from saved activity only |
| Friends, privacy toggles | Done (0005, 0012) |
| Messages | Done (0007); realtime via 0010 with polling fallback and a status line |
| Speaking rooms (WebRTC audio) | Done (0009); STUN only. **Never tested with two real accounts** |
| Leaderboard and achievements | Done (0006, 0009); opt-in |
| Admin | Done (0008) at `/admin`, administrators only |
| PWA | Done; install and offline checked on a production build in desktop Chrome. **Not tested on a phone** |
| Security headers | Done (`web/next.config.ts`); no Content-Security-Policy yet |
| AI features | Done (0013, task H): Google Gemini writing feedback, speaking comments on typed notes, vocabulary helper. Server-only `AI_API_KEY` set in Vercel (Production) on 19 Nov |
| Deployment | Done: https://ielts-6-8.vercel.app (pushes to `main` redeploy automatically) |

## Verified on 19 Nov 2026

| Check | Result | How |
|---|---|---|
| Database rules (membership, isolation, auth hook, friendships, blocks, cards, writing, reading, vocabulary, leaderboard, messaging, admin, rooms, achievements, diagnostic, privacy toggles, AI feedback, call hang-up) | **137 / 137 pass** | `python -I tools\test_rls.py` (embedded PostgreSQL with a simulated `auth` schema) |
| Authored content (30 passages, 150 questions, 104 words, 30 cue cards, 30 Part 1 sets, 30 + 30 writing prompts; unique ids; valid answers; every item reached in 180 days) | 0 failures | `node ..\tools\check_content.mjs` from `web/` |
| TypeScript | Pass | `tsc --noEmit` |
| Lint | 0 errors, 3 warnings (unused `myId` prop and a stale disable comment in `speaking-rooms/[id]/call-room.tsx`; `window.location.href` in `login/login-button.tsx`). The speaking-timer effect error was fixed in task J | `eslint src` |
| Production build | Pass, 33 routes, no warnings | `next build` (Next 16.4.6) |
| Secrets | None in tracked or untracked files; `.env.local` ignored | `git grep` for key patterns |
| PWA | Manifest, icons (192/512, maskable safe zone), service worker active, cache holds only shell files, offline page served with the server stopped | `next start -p 3100`, Chrome |
| AI vocabulary helper, live | Two examples and a gap-fill per word, saved; `gemini-3.5-flash-lite` returned 503 "high demand", fallback `gemini-3.6-flash` answered (about 9 s end to end) | https://ielts-6-8.vercel.app/programme/1/vocabulary, Vercel runtime log |
| Two-account test, 20 Nov (A = production, B = localhost against the same database) | Friend request by invitation code and accept; privacy toggle seen by the friend and hidden again; messages both ways, realtime confirmed on production after the fix in b99a5e4; speaking room invite, call connected both ways with live remote audio tracks | Chrome "Browser 2", two origins so two sign-ins |
| Screens in a browser (signed in, non-admin account) | Dashboard, programme, day pages, reading, writing, speaking, diagnostic, progress, profile with privacy toggles, friends, messages list, speaking-rooms list, 404, offline; light and dark; 375 px and desktop | Chrome ("Browser 2"), same-origin iframes for phone width |

## Not verified

- Supabase's own RLS and Realtime behaviour with two real accounts. Migrations 0004–0012 were applied on 19 Nov; the
  signed-in test account then loaded profile (all privacy switches enabled), vocabulary, friends, messages, speaking
  rooms, diagnostic, leaderboard, achievements and progress without errors.
- Submitting a diagnostic and saving a privacy toggle against the real database (would change real data).
- A call between two different devices and networks (the 20 Nov call ran on one machine, so it proves signalling
  and audio, not NAT traversal without a relay).
- Submitting a listening set (playback checked: all five MP3s decode in Chrome and day 1 shows the player).
- PWA install and layout on a real Android phone and iPhone.
- AI writing feedback and speaking comments live (need a real submitted answer and real notes; not made up for a
  test). Free-tier Gemini capacity varies; a busy model now falls back to the next one.
- `/admin` with an administrator account (soliyevazuhra03@gmail.com was given the admin role on 19 Nov; not yet
  opened in a browser).

## Owner steps

1. ~~Run migrations 0004–0012~~ Done 19 Nov. (0001 had been re-run after 0003, which brought back the broad
   `writing_own` policy; it was dropped again before 0004.)
2. Optional: replace the placeholder listening MP3s with better recordings (same file names).
3. ~~Two-account test~~ Done 20 Nov with soliyevazuhra03 (admin) and h.soliyev@newuu.uz.
4. ~~Deploy~~ Done 19 Nov. Note: finish the Google account chooser within a few minutes, or Supabase rejects the
   sign-in ("OAuth state has expired") and you land back on the login page.
5. ~~Choose an AI provider~~ Done 19 Nov (Gemini, free tier; Google may use free-tier prompts to improve its
   models). Still open: a TURN relay for strict networks (may cost money), a Content-Security-Policy.
6. ~~Push to GitHub~~ Done 19 Nov (`echo05w/ielts-6-8`, private).
7. Commits must be authored as the GitHub account (repo-local `user.email` is the echo05w no-reply address).
   Vercel Hobby blocks deployments whose commit author it cannot match to a Git account.

## Decisions taken without asking

- Target path for the app: `C:\Users\hasan.soliyev\ielts-6-8`. Node 26 and Git are portable installs under
  `C:\Users\hasan.soliyev\tools`, not on PATH.
- The four Mindset books (Foundation, Levels 1–3) are the course source; Levels 2 and 3 carry the 180 days, Level 1 is
  review, Foundation is reference only. Citations use PDF page indices.
- No book text in the app or the repository; every passage, prompt, word example and script is original and labelled
  "authored".
- RLS is the security boundary; `proxy.ts` only redirects. Friends read only `friend_cards` and functions that apply
  the owner's privacy settings.
- The service worker caches no authenticated content.
- Estimated bands are always a range at least one band wide, labelled as not an official result, and never shared
  with friends or used for ranking.
- Display name and username default to visible (as before 0012); every other sharing option defaults to private.
- Calls stay STUN-only until the owner approves a relay.

## Known gaps

- Day counting uses the server's calendar date, not each learner's time zone; friends' streaks count UTC days.
- Some units (for example Level 2 Unit 1) have no Listening pages in the parser's output; curriculum citations for
  those days need checking.
- Mock exams and full-length papers do not exist. Any that are added must be labelled supplementary.
- Vocabulary has no spaced-repetition schedule.
- Speaking has no recording, playback or feedback.
- Automated writing checks are heuristics, not marking.
- Fixed 21 Nov: the "Listening" menu link had no page and showed "Page not found"; it now opens today's set.
- Fixed 21 Nov: most multiple-choice answers in reading, listening and the diagnostic were the second option,
  so always picking it scored far above chance (5/5 on listening day 1). `lib/answer-spread.ts` now places each
  correct option at a fixed position from the question id; `tools/check_content.mjs` fails if more than half the
  answers in a bank share one position. No learner results existed yet, so no stored answers were affected.
- Fixed 21 Nov: listening had only 3 sets. 31 more original sets (`lib/content/listening-bank-2.ts`: 8
  conversations, 7 talks, 6 study discussions, 10 lectures) with placeholder Zira MP3s, so 34 sets now rotate
  (each repeats about every five weeks). `check_content.mjs` checks every set has its MP3.
- Found in the two-account test (20 Nov):
  - Fixed: server-drawn dates were in UTC (rooms showed "11/19/2026, 7:16 PM" for 00:16 Tashkent; message times
    could be wrong on first load). `components/local-time.tsx` now formats in the viewer's zone.
  - Fixed: a callee who reloaded lost the call (signals are deleted when read). The caller re-sends the offer every
    4 s while ringing, rings for up to 60 s, and the 25 s connect timeout starts only after the answer.
  - Fixed: "End call" marked the user as left, which removed the callee from the room. Only "Leave room" does now.
  - Verified live (20 Nov, deploy 055f92b): callee reloaded while ringing, the re-sent call arrived about 20 s
    later, both sides reached Connected with live remote audio, and the callee stayed in the room after the call.
  - Fixed: there was no hang-up signal, so the other person saw "Trying to recover…" and then the strict-network
    message. Migration 0014 (applied live 20 Nov) adds a 'bye' signal, sent by End call, Leave room and the 60 s
    ring limit; the other side shows "The other person ended the call." (or the incoming call disappears).
    Verified live (deploy ea4b5ed): B ended a connected call and A showed this within about 4 s.
  - Still open: calls poll only while the tab is visible. A friend who has left a room cannot be invited to it
    again (the app says so and suggests a new room). Signing out ends that account's sessions on every device
    (Supabase default sign-out scope).

## Handoff log (19 Nov 2026)

| Task | Result |
|---|---|
| A. Screen checks | Contrast tokens fixed, mobile "More" sheet, themed 404, route loading skeleton, request-time fix for Supabase auth |
| B. Listening | Built earlier; waiting for the owner's MP3s |
| C. Writing feedback | `lib/writing-feedback.ts`, live and post-submit panels; network errors handled |
| D. Diagnostic | Migration 0011, two forms, band-range estimate, `/diagnostic`, Progress tile, Dashboard prompt |
| E. Content | Reading 30, vocabulary 104, speaking 30 + 30, writing 30 + 30; `tools/check_content.mjs`; writing rotation now reaches every prompt |
| F. Messages and rooms | Duplicate query removed, safer call polling, strict-network wording, realtime status line, Enter to send |
| G. Privacy | Migration 0012, profile toggles, 20 new database checks |
| H. AI | Owner chose Google Gemini. Migration 0013 (`ai_feedback`, owner-only), `lib/ai/*`, three panels, 20 requests per learner per day, `tools/check_ai.mjs` |
| I. Deployment and PWA | `DEPLOYMENT.md`, security headers, production build and offline check |
| J. Documentation | `README.md` and this file rewritten |
