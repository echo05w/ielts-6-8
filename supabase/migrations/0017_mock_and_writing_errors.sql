-- 0017: mock tests and writing errors in the mistake notebook.
-- 1) mistakes.kind also accepts 'writing' (AI corrections become review cards).
-- 2) mock_attempts stores timed reading + listening mock results with an estimated band range (private to the owner).

alter table public.mistakes drop constraint if exists mistakes_kind_check;
alter table public.mistakes
  add constraint mistakes_kind_check check (kind in ('reading', 'listening', 'writing'));

create table if not exists public.mock_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  taken_at timestamptz not null default now(),
  attempt_index integer not null check (attempt_index >= 0),
  reading_correct integer not null check (reading_correct >= 0),
  reading_total integer not null check (reading_total > 0),
  listening_correct integer not null check (listening_correct >= 0),
  listening_total integer not null check (listening_total > 0),
  reading_band numeric(2,1) not null check (reading_band between 0 and 9),
  listening_band numeric(2,1) not null check (listening_band between 0 and 9),
  band_low numeric(2,1) not null check (band_low between 0 and 9),
  band_high numeric(2,1) not null check (band_high between 0 and 9),
  duration_seconds integer not null default 0 check (duration_seconds between 0 and 14400),
  details jsonb not null default '{}'::jsonb,
  check (band_low <= band_high)
);
create index if not exists mock_attempts_user_idx on public.mock_attempts (user_id, taken_at desc);

alter table public.mock_attempts enable row level security;
drop policy if exists mock_select_own on public.mock_attempts;
create policy mock_select_own on public.mock_attempts for select using (user_id = auth.uid());
drop policy if exists mock_insert_own on public.mock_attempts;
create policy mock_insert_own on public.mock_attempts for insert with check (user_id = auth.uid());
drop policy if exists mock_delete_own on public.mock_attempts;
create policy mock_delete_own on public.mock_attempts for delete using (user_id = auth.uid());
