# IELTS 6 → 8

A private, structured six-month IELTS Academic programme (Band 6 → Band 8 target) for a small group of approved
learners. The 180-day plan follows the Mindset for IELTS books by page reference; all practice text in the app is
original. Read `PROJECT_STATUS.md` for what works, what is tested and what is not.

**Live at https://ielts-6-8.vercel.app** (deployed 19 Nov 2026; pushes to `main` redeploy). See `DEPLOYMENT.md`.

## What the app does

| Area | Features |
|---|---|
| Access | Google sign-in only; an email allowlist enforced by a Supabase auth hook and by row-level security on every table |
| Daily programme | 180 curriculum days; each day has Listening, Reading, Writing, Speaking and Vocabulary activities with explicit completion |
| Listening | Three original scripts with questions, scored on the server, transcript after submit. **Needs MP3 files you supply** (`web/public/audio/README.txt`) |
| Reading | 30 original passages, 5 questions each (True/False/Not Given and multiple choice) with explanations, scored on the server |
| Writing | 30 Task 1 and 30 Task 2 prompts; autosaved drafts, word count, time on task, submit, history, and automated checks (length, paragraphs, overview, position, linking, register, repetition). The checks are not an IELTS band |
| Speaking | 30 Part 2 cue cards, each with Part 3 questions on the same theme, plus 30 rotating Part 1 sets; preparation and speaking timers; completion is a self-report |
| Vocabulary | 104 words, five a day, with definitions, examples and collocations; learned / difficult status per word |
| Diagnostic | Short reading, listening and writing check at checkpoints (days 1, 30, 60 … 180), giving an estimated band **range**; listening is skipped if its audio is missing |
| Progress | Full days, streak, minutes in the last 7 days, per-skill counts (reading average, writing length, words learned) and the latest estimated band range, from saved activity only |
| Friends | Search by username or invitation code, requests, accept/decline/cancel, remove, block |
| Privacy | Profile → "What friends see": display name, username, study streak, programme day, target band. Achievements (Settings) and the leaderboard are separate opt-ins |
| Messages | Private one-to-one messages between accepted friends; live via Supabase Realtime with polling as a fallback |
| Speaking rooms | One-to-one WebRTC audio calls with an accepted friend; not recorded; STUN only (see limitations) |
| Leaderboard | Friends only, opt-in, aggregate study counts; shared achievements |
| Admin | `/admin` for administrators only: member overview and approval |
| PWA | Installable; offline page; the service worker never caches signed-in pages |

## Documents

- `PROJECT_STATUS.md`: current status, verification, open items.
- `DEPLOYMENT.md`: deployment checklist and the PWA check results.
- `NEXT_TASKS.md`: the task handoff (A–J) and the owner's steps.
- `ARCHITECTURE.md`: stack, decisions, security model, free-tier limits.
- `DATABASE_DESIGN.md`: schema, RLS, functions.
- `CURRICULUM_PLAN.md`: 180-day structure and the daily 60-minute plan.
- `MATERIALS_INVENTORY.md`: source books, gaps, copyright approach.

## Repository layout

```
curriculum/programme_180.json    generated 180-day plan
knowledge/index/units.json       unit → skill → page references (no book text)
knowledge/extracted/             book text, LOCAL ONLY (gitignored, never deployed)
supabase/migrations/             0001–0012, applied in order (table below)
supabase/seed_admin.template.sql first-admin bootstrap (fill in; do not commit real emails)
tools/                           extract_pdf.py, build_index.py, clean_index.py, gen_curriculum.py,
                                 gen_seed.py (curriculum); test_rls.py (database rules);
                                 check_content.mjs (authored content)
web/                             Next.js application
web/src/lib/content/             authored reading, vocabulary and writing banks
web/public/audio/                listening MP3s you supply (see its README.txt)
```

## Migrations

Run each file whole, in order, in the Supabase SQL editor.

| File | Adds |
|---|---|
| `0001_init.sql` | Members allowlist, profiles, privacy settings, programmes, completions, writing, friendships, `friend_cards`, auth hook |
| `0002_seed_curriculum.sql` | The 180 curriculum days (generated; do not hand-edit) |
| `0003_activity_workspace.sql` | Activity start/completion and the writing workspace |
| `0004_reading_vocabulary.sql` | Reading results and per-word vocabulary status |
| `0005_friends.sql` | Friend search, request rules (trigger), `my_friendships` |
| `0006_leaderboard.sql` | Friends-only, opt-in leaderboard |
| `0007_messaging.sql` | Conversations, messages, read markers |
| `0008_admin.sql` | Administrator overview and approvals |
| `0009_rooms_achievements.sql` | Speaking rooms, call signalling, stored and shared achievements |
| `0010_realtime_messages.sql` | Adds `messages` to Supabase Realtime (skipped where Realtime does not exist) |
| `0011_diagnostic.sql` | Diagnostic attempts (owner-only, immutable) |
| `0012_privacy_toggles.sql` | Name/username/streak privacy, one naming rule for everything friends see |

## Setup

Requirements: Node.js 20.9+ (tested with 26), Python 3.12 for the tools.

```powershell
cd web
npm install
copy .env.example .env.local     # then fill in the two NEXT_PUBLIC_SUPABASE values
npm run dev                      # http://localhost:3000
```

Rebuild the curriculum or the index from the source PDFs (they stay in your Downloads folder, untouched):

```powershell
python -I tools\extract_pdf.py
python -I tools\build_index.py
python -I tools\clean_index.py
python -I tools\gen_curriculum.py
python -I tools\gen_seed.py
```

`clean_index.py` applies manual fixes for OCR-misread unit headers. Check its output before relying on new page ranges.

## Checks

```powershell
python -I tools\test_rls.py          # database rules: 124 checks on a throwaway PostgreSQL
cd web
node ..\tools\check_content.mjs      # authored content: counts, unique ids, valid answers, rotation
npx tsc --noEmit                     # types
npx eslint src                       # lint
npx next build                       # production build
```

`test_rls.py` needs `pip install pgserver "psycopg[binary]"`. It simulates Supabase's `auth` schema, so the live
project still needs its own sign-in checks (see `PROJECT_STATUS.md`).

## Environment variables

| Name | Where | Required | Notes |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Browser and server | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Browser and server | Yes | Anon / publishable key. Safe in the browser because RLS applies |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only | No | Not read by the app. Never prefix with `NEXT_PUBLIC_` |
| `AI_PROVIDER`, `AI_API_KEY` | Server only | No | Reserved for optional AI features; not read by the app |
| `TURN_URL`, `TURN_USERNAME`, `TURN_CREDENTIAL` | Server only | No | Reserved for a call relay; not read by the app; a relay may cost money |

## Database configuration

1. Create a Supabase project (free).
2. SQL editor: run the migrations `0001` to `0012` in order.
3. Edit `supabase/seed_admin.template.sql`, replacing the placeholder with your admin email in lower case. Run it
   **after** the email is approved and **after** the first sign-in, as described in the file.

## Authentication setup

1. Authentication → Providers → **Google**: enable. Create a Google Cloud OAuth client (Web). Redirect URI:
   `https://<project-ref>.supabase.co/auth/v1/callback`.
2. Authentication → URL Configuration: Site URL = your deployed URL. Redirect URLs include
   `http://localhost:3000/auth/callback` and `https://<your-domain>/auth/callback`.
3. Authentication → Hooks → **Before user created** → `public.hook_before_user_created`.
4. Approve learners by adding their Google emails (lower case) at `/admin` or in `allowed_emails`. To revoke, set
   `revoked_at`.

## Deployment

Vercel (Hobby tier), project root `web`, two environment variables. Full steps and checks: `DEPLOYMENT.md`.

## Maintenance

- Changing the curriculum: edit the generator inputs, rerun `gen_curriculum.py` and `gen_seed.py`, and add a new
  migration rather than editing 0002 in place for a live database.
- Adding tables: enable RLS in the same migration, add policies, and extend `tools/test_rls.py`.
- Adding content: put it in `web/src/lib/content/`, keep it original (cite books by page only), then run
  `check_content.mjs`.
- Supabase free projects pause after inactivity. Open the dashboard and resume if the site stops responding.
- Keep `knowledge/extracted/` and the PDFs out of commits and out of any deployment.

## Known limitations

- Not yet run against a live Supabase project: sign-in, the auth hook and the new-member trigger are tested only on a
  simulated database.
- Listening and the listening part of the diagnostic need MP3 files you supply; none are included.
- Speaking-room calls use STUN only, with no TURN relay. On strict networks (office, school or hotel Wi-Fi, some
  mobile data, VPNs) calls will not connect, and the app says so. A relay can cost money and needs the owner's approval.
- Writing feedback and the diagnostic are automated estimates, clearly labelled; there is no teacher or AI marking.
  Speaking has no recording or feedback.
- Vocabulary rotates five words a day; there is no spaced-repetition scheduling yet.
- Programme day counting uses the server's date, not each learner's time zone. Friends' view of a streak counts UTC
  days.
- No Content-Security-Policy header yet (see `DEPLOYMENT.md`).
- PWA install and the mobile layout have not been tested on a real phone (phone-width checks were done in a desktop
  browser).
