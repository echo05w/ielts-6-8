-- 0015: Telegram bot link.
-- A learner creates a one-time code on the Profile page and sends it to the bot (/start CODE).
-- The bot (server only, service-role key) then links that Telegram chat to the account.
-- Learners can see and remove their own link; codes can only be created for yourself.
-- telegram_state (conversation progress) has no policies at all: only the server touches it.

create table if not exists public.telegram_links (
  user_id uuid primary key references auth.users(id) on delete cascade,
  chat_id bigint not null unique,
  linked_at timestamptz not null default now(),
  reminders boolean not null default true
);
alter table public.telegram_links enable row level security;
drop policy if exists tg_links_select_own on public.telegram_links;
create policy tg_links_select_own on public.telegram_links for select using (user_id = auth.uid());
drop policy if exists tg_links_update_own on public.telegram_links;
create policy tg_links_update_own on public.telegram_links for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists tg_links_delete_own on public.telegram_links;
create policy tg_links_delete_own on public.telegram_links for delete using (user_id = auth.uid());

create table if not exists public.telegram_link_codes (
  code text primary key check (code ~ '^[A-Z0-9]{8}$'),
  user_id uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null default (now() + interval '15 minutes')
);
alter table public.telegram_link_codes enable row level security;
drop policy if exists tg_codes_insert_own on public.telegram_link_codes;
create policy tg_codes_insert_own on public.telegram_link_codes for insert with check (user_id = auth.uid());
drop policy if exists tg_codes_select_own on public.telegram_link_codes;
create policy tg_codes_select_own on public.telegram_link_codes for select using (user_id = auth.uid());
drop policy if exists tg_codes_delete_own on public.telegram_link_codes;
create policy tg_codes_delete_own on public.telegram_link_codes for delete using (user_id = auth.uid());

create table if not exists public.telegram_state (
  chat_id bigint primary key,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.telegram_state enable row level security;
-- no policies: invisible to the anon and authenticated roles.
