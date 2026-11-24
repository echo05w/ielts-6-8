# Deployment checklist (Vercel + Supabase)

Prepared and checked locally on 19 Nov 2026. **Nothing has been deployed.** Every step below that touches an
account (Supabase, Google Cloud, Vercel) is for the owner.

## 1. What was checked locally

| Check | Result |
|---|---|
| `next build` (Next 16.4.6, Turbopack) | Passes; 33 routes, no warnings. Learner pages are partial prerenders whose dynamic parts stream per request |
| Environment variables used by the code | Only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (`web/src/lib/env.ts`). Both are in `web/.env.example` |
| Secrets in the repository | None. `web/.env.local` is git-ignored and untracked; a scan of tracked and untracked files for JWTs, Supabase secret keys, API keys and private keys found nothing |
| Copyrighted material | `*.pdf`, `knowledge/extracted/` and `knowledge/toc/` are git-ignored. `knowledge/index*.json` (page numbers, unit titles, PDF file names, no book text) is not ignored and lives outside `web/`, so it is never deployed |
| OAuth redirect | Built from the request origin (`window.location.origin`, `new URL(request.url).origin`), so the same code works on localhost, preview and production URLs |
| Security headers | Added in `web/next.config.ts`: `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options: SAMEORIGIN`, `Permissions-Policy` (microphone for speaking rooms only). `X-Powered-By` removed. Vercel adds HSTS |
| Authenticated HTML caching | `Cache-Control: private, no-store` on pages such as `/login` and `/offline` |

## 2. PWA check (production build, `next start -p 3100`, Chrome)

| Item | Result |
|---|---|
| Manifest | `/manifest.webmanifest` served as `application/manifest+json`; name, short name, `start_url: /dashboard`, standalone, theme colour; linked from every page with `theme-color` and `viewport-fit=cover` |
| Icons | `icon-192.png` is 192×192, `icon-512.png` is 512×512; the maskable artwork sits inside the 80 % safe zone. Also used as `apple-touch-icon` |
| Service worker | Registers in production only, scope `/`, controls the page. `sw.js` is served `Cache-Control: no-cache`, so updates reach installed apps |
| What is cached | Only `/offline`, the manifest and the two icons (cache `shell-v1`). No authenticated pages, API or Supabase responses |
| Offline | With the server stopped, navigating to `/progress` showed the "You are offline" page |

Not verified: installing on a real phone (Android "Add to Home screen", iOS Safari), and the offline page's styling on a
device that has never loaded the site's CSS (its stylesheet is not precached; the text still shows). Test both on
devices after the first deploy.

## 3. Owner steps, in order

1. **Supabase database.** In the SQL editor run `supabase/migrations/0004` … `0012` in order (whole files). Then check the
   items `PROJECT_STATUS.md` lists as needing the live service (sign-in, the auth hook, the new-member trigger).
2. **Supabase realtime.** Migration 0010 adds `messages` to the `supabase_realtime` publication, so no dashboard
   switch is needed. Check under Database → Publications that `messages` is listed. A conversation page then shows
   "Live · new messages arrive instantly" once the first message arrives that way.
3. **Vercel project.** Import the repository, set **Root Directory = `web`**, framework Next.js (defaults for build and
   output). Node 20 or newer.
4. **Vercel environment variables** (Production and Preview):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` (the anon / publishable key, never the service-role key)

   Nothing else is required. Leave `SUPABASE_SERVICE_ROLE_KEY`, `AI_*` and `TURN_*` unset; the app does not read them.
5. **Supabase Auth → URL configuration.** Site URL = the production URL. Redirect URLs: add
   `https://<production-domain>/auth/callback` and, for previews, `https://*-<team>.vercel.app/auth/callback`
   (keep `http://localhost:3000/auth/callback` for local work).
6. **Google Cloud OAuth client.** The authorised redirect URI stays the Supabase one
   (`https://<project-ref>.supabase.co/auth/v1/callback`); add the production domain to authorised JavaScript origins
   if the consent screen asks for it.
7. **Smoke test after deploy:** sign in with an approved account, an unapproved account (must reach
   `/not-approved`), open the offline page, install the PWA on a phone, and do the two-account messaging and call test.

## 4. Known limits for production

- **Content-Security-Policy** is not set. Next inlines bootstrap scripts, so a strict CSP needs per-request nonces and
  testing with Google sign-in and Supabase; add it as a separate change.
- **Calls** use STUN only. Strict networks will not connect. A TURN relay may cost money and needs the owner's approval.
- **Vercel Hobby** is for personal, non-commercial use; Supabase free projects pause after inactivity.
- **Listening audio** files are not in the repo; add them to `web/public/audio/` (see its README) before relying on
  Listening or the listening part of the diagnostic.

## Telegram bot (added 21 Nov 2026)

Practice in Telegram: reading, listening, vocabulary, writing, speaking, daily reminder. Progress is shared with the website.

Owner steps:
1. Telegram -> @BotFather -> /newbot -> choose a name and a username ending in `bot`. Copy the token (treat it like a password).
2. Supabase SQL editor: run `supabase/migrations/0015_telegram.sql`.
3. Vercel -> Project -> Settings -> Environment Variables (Production): `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET` (random), `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET` (random), optional `NEXT_PUBLIC_TELEGRAM_BOT_USERNAME`. Redeploy.
4. Register the webhook once (in PowerShell, with your own token and secret):
   `Invoke-RestMethod "https://api.telegram.org/bot<TOKEN>/setWebhook" -Method Post -Body @{ url = "https://ielts-6-8.vercel.app/api/telegram/webhook"; secret_token = "<WEBHOOK_SECRET>" }`
5. Website -> Profile -> Connect Telegram -> send the code to the bot.

Security: the webhook refuses requests without the secret header. It uses the service-role key, so every query in `web/src/lib/telegram/bot.ts` filters by the linked user. Daily reminder runs at 03:00 UTC (08:00 Tashkent) via `web/vercel.json`.

## Added 22 Nov 2026
- **Migration 0016** (mistake notebook, table `mistakes`): run in the Supabase SQL editor. Until it is applied, /review says so and nothing breaks.
- **Review mistakes** page and Telegram `/review`: wrong reading/listening answers return after 1, 2, 4, 8, 16, 32 days.
- **Telegram voice notes**: during /speaking, send a voice message; Gemini transcribes it and comments (uses the AI daily limit; audio is not stored). Uses `generateContent` with inline audio in `web/src/lib/ai/transcribe.ts`; if Google changes that API the bot falls back to asking for typed notes.
- **Evening nudge**: second cron (14:00 UTC = 19:00 Tashkent), only when today's activities are unfinished.
- **Listening gap-fill**: sentences from the transcript with the key number/price/time blanked (`web/src/lib/listening-gaps.ts`), plus a 30-second reading time before play.

### Telegram setup, simplified (22 Nov 2026)
Bot: @ielts_6to8_coach_bot. Vercel env vars needed: `TELEGRAM_BOT_TOKEN`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET` (any random text). `TELEGRAM_WEBHOOK_SECRET` is no longer used (derived from the token). After redeploying, open `https://ielts-6-8.vercel.app/api/telegram/setup` once: it registers the webhook and the command menu.

## Added 22 Nov 2026 (second batch)
- **Migration 0017** (mock tests + writing corrections in the notebook): run in the Supabase SQL editor.
- **Mock test** (/mock): 3 reading passages + 3 listening recordings in one sitting, estimated band range from the published raw-score tables (`web/src/lib/band.ts`). Reading and listening only; always labelled as an estimate.
- **Writing error tracker**: AI corrections on essays (website and Telegram) become rewrite cards in /review, tagged by error type; the review page shows your most frequent error types.
- **Band trend** on /progress: diagnostics and mock tests plotted as ranges.
- **Weekly report** (Telegram `/week`, and automatically on Sundays with the evening cron).
- **Health check** (morning cron): database, token and webhook are checked; problems are sent to the owner's Telegram chat (optional env `ALERT_CHAT_ID`, otherwise the earliest linked chat) and a wrong webhook is re-registered automatically.
- **Smoke test**: `node tools/smoke.mjs [url]` checks the live site's public behaviour after a deploy.

- **Telegram speaking mock** (`/speakmock`): 3 Part 1 questions, a Part 2 cue card, 3 Part 3 questions; answer each with a voice note (or typed text). Each voice note is transcribed with Gemini; at the end one report (fluency, vocabulary, grammar, useful language, pace, fillers, Part 2 length). No band score; pronunciation is not judged. Uses about 8 AI requests of the daily limit. After deploying, open `/api/telegram/setup` once to refresh the command menu.

## Bob the Cat (23 Nov 2026)
- Mascot cut-out: `web/public/img/bob.png` (made from the supplied photo; it shows a Cambridge IELTS book cover, so check you are happy with that on a public-facing app).
- Every page header inside the app is styled as the bold hero (CSS only: `.app-content > div > header:first-of-type` in `globals.css`), with Bob in front of the lettering.
- **Bob chat**: floating button on every signed-in page, and in Telegram via `/bob` or any plain-text message. Uses the existing Gemini key; 40 questions per learner per 24 h. Messages are not stored (only a counter row). Run migration `0018_bob_chat.sql` so the counter can be saved; before that the chat works but is not rate-limited.

## London scroll experience (23 Nov 2026)
- Images in `web/public/img`: `bigben-blue.png` (cut-out), `london-letters.png` (cut-out), `london-night.jpg`, `london-postcard.jpg`, `london-poster.jpg` (supplied by the owner from Pinterest: confirm usage rights; the New York plates image was not used).
- Dashboard: `DayHero` (giant DAY n behind a cut-out Big Ben), parallax `LondonCard` with the word of the day (replaces the old "no vocabulary yet" text), real list of today's 5 words.
- Programme, Review and Mock test pages: a parallax London card; Progress: the LONDON letters banner.
- All cards inside the app fade up as they scroll into view (`ScrollReveal`), re-armed on every page change; nothing is hidden without JavaScript or with reduced motion.

## Bob as a toy (23 Nov 2026)
- `BobPet` (components/bob-pet.tsx): Bob is a real draggable element over the page header / dashboard hero. Grab and drag him anywhere; 10 s after you let go he slides back. Noises are synthesised with the Web Audio API (`lib/bob-sounds.ts`): squeak, meow, boing, slide-whistle while dragged, purr when held still, and a chipmunk-pitched British phrase (browser text-to-speech). Sound can be switched off with the speaker button in the Bob chat header (localStorage `bob-sound`).

- **Bob spells words**: drop Bob on any element with `data-bob-word` (vocabulary cards, dashboard word list and word of the day, difficult-word review cards) and he spells it letter by letter (browser speech, squeaky pitch) with the letters lighting up, says the word, meows, and goes home 10 s later.

- **Free speaking check**: `SpeakingRecorder` on the Speaking day page records your voice in the browser (MediaRecorder, kept in memory only, played back on the page) and shows live text from the browser's own speech recognition (Chrome/Edge/Safari). It shows words, pace and fillers, lets you fix the text, and hands it to the AI-comments panel on request. Bob's spelling falls back to squeaks if the device has no speech voice.

## Bot upgrade (24 Nov 2026)
- **Migration 0019** (bot language, Bob memory, Quick 5 streak, study timers) and **supabase/cron_tick.sql** (once-a-minute heartbeat via pg_cron + pg_net that calls `/api/telegram/tick`; needed for the timer's "time is up" message). Run both in the Supabase SQL editor, then open `/api/telegram/setup` once to refresh the command list.
- New commands: `/menu` (persistent buttons), `/lang uz|ru|en` (Bob explains in Uzbek/Russian/English), `/forget`, `/cards` (flashcards, updates difficult/learned words), `/quick` (Quick 5 vocabulary quiz with a daily streak), `/timer N`, `/say` (say-a-word check: voice note compared word by word), and photos of handwriting (Gemini reads them; feedback; corrections go to /review).
- Bob's Telegram chat memory: last 6 turns kept in `telegram_links.bob_history` for up to 6 hours so he can follow the conversation; `/forget` clears it. Web chat is still stateless.
- All AI actions in the bot (Bob, say-a-word, photo reading, photo feedback) count against the same 40 requests per 24 hours.
