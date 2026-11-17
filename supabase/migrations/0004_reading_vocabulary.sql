-- 0004: reading scores and vocabulary status.
-- activity_completions gets a details column for objective results (e.g. reading correct/total).
-- user_vocabulary holds each learner's status per word. Private to the owner.

alter table public.activity_completions
  add column if not exists details jsonb not null default '{}'::jsonb;

create table if not exists public.user_vocabulary (
  user_id      uuid not null references public.user_profiles(id) on delete cascade,
  word_id      text not null check (char_length(word_id) between 1 and 64),
  status       text not null default 'new' check (status in ('new','learned','difficult')),
  review_count int not null default 0 check (review_count >= 0),
  updated_at   timestamptz not null default now(),
  primary key (user_id, word_id)
);

alter table public.user_vocabulary enable row level security;

drop policy if exists vocab_select_own on public.user_vocabulary;
create policy vocab_select_own on public.user_vocabulary
  for select using (public.is_member() and user_id = auth.uid());

drop policy if exists vocab_insert_own on public.user_vocabulary;
create policy vocab_insert_own on public.user_vocabulary
  for insert with check (public.is_member() and user_id = auth.uid());

drop policy if exists vocab_update_own on public.user_vocabulary;
create policy vocab_update_own on public.user_vocabulary
  for update using (public.is_member() and user_id = auth.uid())
  with check (public.is_member() and user_id = auth.uid());

drop policy if exists vocab_delete_own on public.user_vocabulary;
create policy vocab_delete_own on public.user_vocabulary
  for delete using (public.is_member() and user_id = auth.uid());
