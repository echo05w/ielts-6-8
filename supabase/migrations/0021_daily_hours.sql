-- Each learner chooses how long to study each day: 1 hour or 2 hours.
-- Null means they have not chosen yet (the app uses the 2-hour plan and asks them).
-- The existing policy programme_own already limits each row to its owner.
alter table public.user_programmes
  add column if not exists daily_hours smallint
  check (daily_hours is null or daily_hours in (1, 2));
