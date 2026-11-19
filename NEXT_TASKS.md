# Handoff: remaining work for IELTS 6→8

Project folder: `C:\Users\hasan.soliyev\ielts-6-8`
App: `web/` (Next.js 16, Supabase). Last commit: `c3d191c` (Listening), earlier commits cover every feature listed as built in `PROJECT_STATUS.md`.

## Ground rules (read first)

- **Never enter passwords, API keys, card or ID numbers, or change Supabase/Google/Vercel account settings.** The owner does those steps.
- **Never send messages, publish, or deploy** without the owner's explicit go-ahead.
- **Copyright:** do not copy text from the Cambridge PDFs into the app. Write original material and cite the book by page reference only.
- **Do not fabricate audio, scores, or user data.** Listening audio is supplied by the owner.
- **Keep the database tests green.** Run `python -I tools\test_rls.py` after any SQL change. It must report 0 failures (currently 89 passing).
- **Before `next build`,** stop the dev server (`node` processes running `next`). Restart it afterwards with `npm run dev -- -p 3000` in `web/`.
- **Tooling paths** (Node and Git are not on PATH): Node at `C:\Users\hasan.soliyev\tools\node\node-v26.13.1-win-x64`, Git at `C:\Users\hasan.soliyev\tools\git\cmd`.

## Owner's steps (only the owner can do these)

1. Supabase SQL editor: run `supabase/migrations/0004` through `0012`, in order, copying each whole file. (0011 = diagnostic, 0012 = privacy toggles; both added by Claude desktop.)
2. Realtime for `messages`: migration 0010 enables it. Check under Database → Publications that `messages` is listed.
3. Add the three listening MP3 files (paths in `web/public/audio/README.txt`).
4. Two-account test on two devices: messaging, speaking-room call.
5. Vercel: create the project, set env vars, add the production URL to Supabase Auth redirect URLs and Google OAuth.

## Tasks for Claude desktop

### A. Verify the built screens (highest priority)
1. Open each page at phone width (375px) and desktop width. Check layout, no horizontal scroll, readable contrast in light and dark mode: Dashboard, Programme, Day page, Reading, Writing, Speaking, Vocabulary, Listening, Friends, Messages, Speaking Rooms, Leaderboard, Progress, Settings, Admin, Profile.
2. Fix any layout or contrast problems found, and report what changed.
3. Dev-only badge "Blocking Route: Date.now() during prerendering" (1 issue) still shows in `next dev`. The production build passes. Find the cause and fix it, or document it as dev-only.

### B. Listening
4. Once the owner adds the MP3s: confirm playback, submit, scoring, and transcript reveal for each of the three sets. Do not change the scripts' answer keys without checking the script text.

### C. Writing feedback (currently "not available")
5. Build automated, clearly labelled feedback for writing: word count against the task minimum, paragraph count, and a short checklist per task. Label it as automated and not an IELTS band. No AI calls yet.

### D. Diagnostic and estimated band (currently "Not measured")
6. Add a diagnostic set (one reading, one listening, one writing prompt) to run on Day 1 and at intervals. Estimated band logic must show a range and say it is an estimate, not an official result. Store results in `activity_completions` or a new table with RLS, and add tests to `tools/test_rls.py` for any new table.

### E. Content expansion (authored, original)
7. Reading: add passages until there are at least 30, covering the day rotation in `web/src/lib/reading-passages.ts`. Each needs five questions with explanations.
8. Vocabulary: expand `web/src/lib/vocabulary-items.ts` to at least 100 words, each with an original example sentence. Keep the 5-words-per-day rotation working.
9. Speaking: add Part 1 and Part 3 question sets for more days (see `speaking-prompts.ts`).
10. Writing: add prompts so every day has a task (see `writing-prompts.ts`).

### F. Messaging and rooms polish
11. Messages: confirm realtime delivery after the owner enables it. Remove the duplicated `my_friendships` call in `web/src/app/(app)/speaking-rooms/[id]/page.tsx` (it is called twice).
12. Speaking rooms: calls use STUN only. Note in the UI and docs that strict networks fail. Do not add a TURN server without the owner's approval, because it can cost money.

### G. Profile and privacy
13. Profile page: add privacy toggles for what friends see (display name, username, progress streak), backed by `user_privacy_settings`. Friends must still see only the `friend_cards` fields. Add RLS tests.

### H. Optional AI features (only if the owner approves a provider)
14. Design an AI provider interface (no key in code; key read from a server-only env var). Do not call any provider until the owner supplies a key and approves the choice. Keep AI output labelled as automated.

### I. Deployment and PWA
15. Prepare for Vercel: check `web/.env.example` lists every required variable, and that no secret is committed. Do not deploy.
16. PWA: check the manifest and icons, and that the offline page works in a production build (`npm run build` then `npm start`). Report results.

### J. Documentation
17. Update `README.md`. It still says Friends and Progress are not built, and it does not list migrations 0003 to 0010. Update `PROJECT_STATUS.md` to match the features in the repo.

## How to report back
For each task: what changed (file paths), the commands run and their results, and what is still unverified (for example anything needing a real device or a real account).
