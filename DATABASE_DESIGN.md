# Database Design

Database: Supabase PostgreSQL. Migrations: `supabase/migrations/` (apply in order). Tested with `tools/test_rls.py`.

## Implemented (migrations 0001–0002)

| Table | Purpose | Who can read | Who can write |
|---|---|---|---|
| `allowed_emails` | Approved members (lower-case email, revocation timestamp) | Nobody through the API (service role only) | Service role (admin tooling) |
| `user_profiles` | Display name, username, bio, target band, role, invitation code | Owner | Owner (role fixed to `learner`); admin role set via SQL/service role |
| `user_privacy_settings` | Per-metric sharing flags, leaderboard opt-in. Default: everything private, except `share_display_name` and `share_username` (0012), which default to shown because names were always visible to friends before | Owner | Owner |
| `user_programmes` | Start date and current day | Owner | Owner |
| `curriculum_days` | The 180 days: phase, day kind, unit, section page references (reference data) | Any approved member | Migrations only |
| `activity_completions` | One row per (learner, day, activity). Status `in_progress` or `completed`; `completed` requires `completed_at` | Owner | Owner |
| `writing_submissions` | Drafts and submissions with prompt provenance (`book`, `authored`, `user`) | Owner | Owner |
| `friendships` | Requests and states: `pending`, `accepted`, `declined`, `cancelled`, `blocked` | Either party | Requester creates; either party updates or deletes |
| `friend_cards` (view) | Share-approved card fields for the viewer and accepted friends: display name, avatar, username, target band, programme day, study streak (each null when not shared) | Self and accepted friends | Read-only |

### Functions

- `is_member()`: caller is in `allowed_emails` and not revoked. Used by every policy.
- `are_friends(a, b)`: accepted friendship in either direction.
- `is_blocked_between(a, b)`: a block exists in either direction.
- `hook_before_user_created(jsonb)`: Supabase Auth hook. Rejects non-allowlisted emails with HTTP 403. Granted only to `supabase_auth_admin`.
- `handle_new_member()`: trigger on `auth.users` insert. Creates profile, privacy and programme rows.

### Design notes

- `friend_cards` is a view with `security_invoker = false`, so it can read the privacy and programme tables. Access is enforced inside the view's `WHERE` clause (`is_member()` and `are_friends()` or self). If that clause changes, friend visibility changes with it. Test coverage is in `tools/test_rls.py`.
- Friends never read `user_profiles` directly. That table holds the invitation code and role.
- Names shown to other members (`friend_cards`, `find_member`, `my_friendships`, `my_conversations`, `friend_leaderboard`) all go through `shown_name()`: the display name if shared, else `@username` if shared, else "A learner". A hidden username is also not searchable; the invitation code still works. The owner always sees their own values.
- `study_streak` in `friend_cards` counts consecutive UTC days with a completed activity, ending today or yesterday (UTC). The Progress page counts in the learner's local day, so the two can differ by one around midnight.
- `activity_completions` has a `CHECK` so a completed activity always has a completion time. Opening an activity writes nothing or an `in_progress` row only.
- Curriculum days are generated: `tools/gen_curriculum.py` writes `curriculum/programme_180.json`, and the migration seed is generated from that file. Do not hand-edit the seed.
- Source citations are stored as page references (`section_refs`), not book text.

## Planned (not yet migrated)

These tables are part of the plan and are added in later milestones, each with its own RLS policies and tests:

- Listening, reading and speaking attempts with item-level answers (Milestone 3).
- Vocabulary items, per-user vocabulary and review history (Milestone 3).
- Writing assessments, including estimated bands labelled as automated (Milestone 4).
- Diagnostic assessments and progress snapshots (Milestone 4).
- Conversations, messages, notifications (Milestone 5). Only participants can read messages.
- Speaking rooms, participants, peer feedback (Milestone 6). Participants only.
- Achievements and leaderboard views (Milestone 5).

## Conventions

- Every table has RLS enabled before any policy is added. Tables without policies are closed to the API by default.
- Writes that change ownership or role are never permitted through policies (for example, learners cannot set `role = 'admin'`).
- Timestamps are `timestamptz`. Dates for programme start use `date`.
