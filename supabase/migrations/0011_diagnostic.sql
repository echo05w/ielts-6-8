-- 0011: diagnostic attempts and the estimated band range.
-- A diagnostic is one reading set, one listening set (only when its audio exists) and one writing
-- prompt. Reading and listening are scored on the server; writing gets automated checks only and is
-- never turned into a band. The stored range is an ESTIMATE from a short practice test, not an
-- official IELTS result, and the app labels it that way wherever it is shown.
--
-- Private to the owner: no friend or leaderboard view reads this table. Attempts are immutable
-- once saved (no update or delete policy), like submitted writing.

create table if not exists public.diagnostic_attempts (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references public.user_profiles(id) on delete cascade,
  form_id             text not null check (char_length(form_id) between 1 and 32),
  programme_day       int check (programme_day between 1 and 180),
  reading_correct     int not null check (reading_correct >= 0),
  reading_total       int not null check (reading_total > 0 and reading_correct <= reading_total),
  listening_correct   int check (listening_correct >= 0),
  listening_total     int check (listening_total > 0),
  writing_body        text not null default '' check (char_length(writing_body) <= 20000),
  writing_words       int not null default 0 check (writing_words >= 0),
  writing_checks_met  int not null default 0 check (writing_checks_met >= 0),
  writing_checks_total int not null default 0 check (writing_checks_total >= writing_checks_met),
  band_low            numeric(2,1) not null check (band_low between 0 and 9),
  band_high           numeric(2,1) not null check (band_high between 0 and 9 and band_high >= band_low),
  details             jsonb not null default '{}'::jsonb,
  completed_at        timestamptz not null default now(),
  -- Listening is either fully present or fully absent.
  check ((listening_correct is null) = (listening_total is null)),
  check (listening_correct is null or listening_correct <= listening_total)
);

create index if not exists diagnostic_attempts_user_idx
  on public.diagnostic_attempts (user_id, completed_at desc);

alter table public.diagnostic_attempts enable row level security;

drop policy if exists diagnostic_select_own on public.diagnostic_attempts;
create policy diagnostic_select_own on public.diagnostic_attempts
  for select using (public.is_member() and user_id = auth.uid());

drop policy if exists diagnostic_insert_own on public.diagnostic_attempts;
create policy diagnostic_insert_own on public.diagnostic_attempts
  for insert with check (public.is_member() and user_id = auth.uid());

-- No update or delete policy: a saved attempt cannot be changed by the learner.
