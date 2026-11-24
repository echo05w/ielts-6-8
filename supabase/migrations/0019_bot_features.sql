-- 0019: Telegram bot features.
--  - telegram_links: Bob's language (en/uz/ru), a short rolling chat memory (last turns, auto-ignored after 6 hours; /forget clears it),
--    and the Quick 5 daily streak.
--  - telegram_timers: study timers started with /timer; a once-a-minute tick (see supabase/cron_tick.sql) sends the "time is up" message.
-- Both are written only by the server (service role). Learners can still read/delete their own link row (existing policies).

alter table public.telegram_links
  add column if not exists lang text not null default 'en',
  add column if not exists bob_history jsonb not null default '[]'::jsonb,
  add column if not exists bob_at timestamptz,
  add column if not exists quick_streak integer not null default 0,
  add column if not exists quick_last date;

alter table public.telegram_links drop constraint if exists telegram_links_lang_check;
alter table public.telegram_links
  add constraint telegram_links_lang_check check (lang in ('en', 'uz', 'ru'));

create table if not exists public.telegram_timers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  chat_id bigint not null,
  minutes integer not null check (minutes between 1 and 180),
  started_at timestamptz not null default now(),
  ends_at timestamptz not null,
  notified boolean not null default false,
  cancelled boolean not null default false
);
create index if not exists telegram_timers_due_idx on public.telegram_timers (ends_at) where notified = false and cancelled = false;
create index if not exists telegram_timers_user_idx on public.telegram_timers (user_id, started_at desc);

alter table public.telegram_timers enable row level security;
-- no policies: invisible to the anon and authenticated roles; only the server touches it.
