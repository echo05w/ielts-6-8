-- 0016: mistake notebook with spaced review.
-- Wrong reading and listening answers are saved here (by the website and the Telegram bot).
-- Each item comes back after 1, 2, 4, 8, 16 and 32 days while you get it right; "again" resets to tomorrow.
-- Private to the owner.

create table if not exists public.mistakes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('reading', 'listening')),
  item_id text not null check (char_length(item_id) <= 120),
  prompt text not null check (char_length(prompt) <= 600),
  correct text not null check (char_length(correct) <= 300),
  explanation text not null default '' check (char_length(explanation) <= 600),
  created_at timestamptz not null default now(),
  due_at timestamptz not null default (now() + interval '1 day'),
  interval_days integer not null default 1 check (interval_days between 1 and 365),
  reps integer not null default 0 check (reps >= 0),
  mastered boolean not null default false,
  unique (user_id, kind, item_id)
);
create index if not exists mistakes_due_idx on public.mistakes (user_id, mastered, due_at);

alter table public.mistakes enable row level security;
drop policy if exists mistakes_select_own on public.mistakes;
create policy mistakes_select_own on public.mistakes for select using (user_id = auth.uid());
drop policy if exists mistakes_insert_own on public.mistakes;
create policy mistakes_insert_own on public.mistakes for insert with check (user_id = auth.uid());
drop policy if exists mistakes_update_own on public.mistakes;
create policy mistakes_update_own on public.mistakes for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists mistakes_delete_own on public.mistakes;
create policy mistakes_delete_own on public.mistakes for delete using (user_id = auth.uid());
