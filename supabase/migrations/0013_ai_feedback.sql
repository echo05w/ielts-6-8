-- 0013: automated AI feedback (task H), provider chosen by the owner: Google Gemini.
-- Stores the model's feedback so a learner can reread it without a new request, and so the app can cap
-- how many requests each learner makes per day (checked by the server before calling the provider).
--
-- Private to the owner: no friend, leaderboard or admin view reads this table. Saved feedback cannot be
-- edited (no update policy); the learner may delete their own rows. The input text itself (essay,
-- speaking notes) is NOT stored here: writing stays in writing_submissions, speaking notes are not kept.
-- AI output is labelled in the app as automated and never as an official IELTS result.

create table if not exists public.ai_feedback (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.user_profiles(id) on delete cascade,
  kind        text not null check (kind in ('writing', 'speaking', 'vocabulary')),
  day_number  int not null check (day_number between 1 and 180),
  ref_id      text not null check (char_length(ref_id) between 1 and 64),
  model       text not null check (char_length(model) between 1 and 64),
  output      jsonb not null,
  created_at  timestamptz not null default now()
);

create index if not exists ai_feedback_user_time on public.ai_feedback (user_id, created_at desc);
create index if not exists ai_feedback_user_ref on public.ai_feedback (user_id, kind, ref_id);

alter table public.ai_feedback enable row level security;

drop policy if exists ai_feedback_select_own on public.ai_feedback;
create policy ai_feedback_select_own on public.ai_feedback
  for select using (public.is_member() and user_id = auth.uid());

drop policy if exists ai_feedback_insert_own on public.ai_feedback;
create policy ai_feedback_insert_own on public.ai_feedback
  for insert with check (public.is_member() and user_id = auth.uid());

drop policy if exists ai_feedback_delete_own on public.ai_feedback;
create policy ai_feedback_delete_own on public.ai_feedback
  for delete using (public.is_member() and user_id = auth.uid());

-- No update policy: saved feedback is not editable.
