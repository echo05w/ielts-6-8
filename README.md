# IELTS 6 → 8

A private, adaptive six-month IELTS Academic programme (Band 6 → Band 8 target) built from the Mindset for IELTS books. Read `PROJECT_STATUS.md` first for what works and what does not.

## Documents

- `PROJECT_STATUS.md`: milestones, verification, blockers.
- `MATERIALS_INVENTORY.md`: source files, gaps, copyright approach.
- `CURRICULUM_PLAN.md`: 180-day structure and daily 60-minute plan.
- `ARCHITECTURE.md`: stack, decisions, security model, free-tier limits.
- `DATABASE_DESIGN.md`: schema, RLS, functions.

## Repository layout

```
curriculum/programme_180.json    generated 180-day plan
knowledge/index/units.json       unit → skill → page references (no book text)
knowledge/extracted/             book text, LOCAL ONLY (gitignored)
supabase/migrations/             0001 schema + RLS, 0002 curriculum seed
supabase/seed_admin.template.sql first-admin bootstrap (fill in; do not commit real emails)
tools/                           extract_pdf.py, build_index.py, clean_index.py,
                                 gen_curriculum.py, gen_seed.py, test_rls.py
web/                             Next.js application
```

## Setup

Requirements: Node.js 20.9+ (tested with 26 LTS), Python 3.12 for the tools.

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

## Environment variables

| Name | Where | Required | Notes |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Browser and server | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Browser and server | Yes | Publishable/anon key. Safe in the browser because RLS applies. |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only | Not yet | Only for admin tooling. Never prefix with `NEXT_PUBLIC_`. |
| `AI_PROVIDER`, `AI_API_KEY` | Server only | No | Optional AI features (later milestone) |
| `TURN_URL`, `TURN_USERNAME`, `TURN_CREDENTIAL` | Server only | No | Optional relay for calls; may cost money |

## Database configuration

1. Create a Supabase project (free).
2. SQL editor: run `supabase/migrations/0001_init.sql`, then `0002_seed_curriculum.sql`.
3. Edit `supabase/seed_admin.template.sql`, replacing the placeholder with your admin email in lower case. Run it **after** the email is approved and **after** the first sign-in, as described in the file.
4. Verify locally at any time: `python -I tools\test_rls.py` (needs `pip install pgserver "psycopg[binary]"`). It runs the migrations on a throwaway PostgreSQL and checks 28 access rules.

## Authentication setup

1. Authentication → Providers → **Google**: enable. Create a Google Cloud OAuth client (Web). Redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`.
2. Authentication → URL Configuration: Site URL = your deployed URL. Redirect URLs include `http://localhost:3000/auth/callback` and `https://<your-app>.vercel.app/auth/callback`.
3. Authentication → Hooks → **Before user created** → `public.hook_before_user_created`.
4. Add approved learners' Google emails to `allowed_emails` (SQL editor, lower case). To revoke, set `revoked_at`.

## Deployment (Vercel, free Hobby tier)

1. Push the repository to GitHub (or use the Vercel CLI).
2. Import the `web/` folder as the project root.
3. Add the two `NEXT_PUBLIC_SUPABASE_*` variables in Project Settings → Environment Variables.
4. Deploy. Then update the Supabase redirect URLs to the production address.
5. Test from a separate browser session (not your signed-in one) with an approved and an unapproved Google account.

## Maintenance

- Changing the curriculum: edit the generator inputs, rerun `gen_curriculum.py` and `gen_seed.py`, and add a new migration rather than editing 0002 in place for a live database.
- Adding tables: enable RLS in the same migration, add policies, and extend `tools/test_rls.py`.
- Supabase free projects pause after inactivity. Open the dashboard and resume if the site stops responding.
- Keep `knowledge/extracted/` out of commits and out of any public deployment.

## Known limitations

- Only the sign-in, access gate, dashboard, programme overview and profile are built. Other sections show "coming soon".
- Sign-in and the auth hook have not been tested against a live Supabase project.
- Activities cannot yet be completed; no progress is recorded.
- Day counting uses the server's date, not each learner's time zone.
- Mindset book listening audio is not included; listening needs audio you supply.
- Vocabulary is not yet extracted.
- Calls will need TURN for some networks; STUN alone is not reliable.
- Mobile and PWA install have not been tested on devices.
