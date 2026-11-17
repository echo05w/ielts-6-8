-- 0003: writing workspace support.
-- One editable draft per learner, per programme day and task type.
-- Submitted attempts are kept as history (never overwritten).

alter table public.writing_submissions
  add column if not exists time_spent_seconds int not null default 0 check (time_spent_seconds >= 0),
  add column if not exists prompt_id text;

create unique index if not exists writing_one_draft_per_day
  on public.writing_submissions (user_id, day_number, task_type)
  where status = 'draft';

-- Learners may delete their own unsubmitted drafts only (submitted attempts are kept).
drop policy if exists writing_own on public.writing_submissions;

create policy writing_select_own on public.writing_submissions
  for select using (public.is_member() and user_id = auth.uid());

create policy writing_insert_own on public.writing_submissions
  for insert with check (public.is_member() and user_id = auth.uid());

create policy writing_update_own on public.writing_submissions
  for update using (public.is_member() and user_id = auth.uid() and status = 'draft')
  with check (public.is_member() and user_id = auth.uid());

create policy writing_delete_own_draft on public.writing_submissions
  for delete using (public.is_member() and user_id = auth.uid() and status = 'draft');
