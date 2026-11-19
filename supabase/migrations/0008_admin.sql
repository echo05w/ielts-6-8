-- 0008: administrator tools.
-- Administrators can: see aggregate totals, and approve or revoke member emails.
-- Administrators cannot read anyone's writing, messages, recordings, or individual activity rows.
-- Admin role can only be granted in the database (SQL editor / service role), never by a learner.

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_profiles p
    where p.id = auth.uid() and p.role = 'admin'
  ) and public.is_member();
$$;

-- Aggregate totals only. No names, no per-person rows.
create or replace function public.admin_overview()
returns json
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  result json;
begin
  if not public.is_admin() then
    raise exception 'administrators only';
  end if;

  select json_build_object(
    'approved_members', (select count(*) from public.allowed_emails where revoked_at is null),
    'revoked_members', (select count(*) from public.allowed_emails where revoked_at is not null),
    'learner_profiles', (select count(*) from public.user_profiles),
    'active_learners_7d', (
      select count(distinct user_id) from public.activity_completions
      where status = 'completed' and completed_at >= now() - interval '7 days'
    ),
    'completed_activities_7d', (
      select count(*) from public.activity_completions
      where status = 'completed' and completed_at >= now() - interval '7 days'
    ),
    'submitted_writing_7d', (
      select count(*) from public.writing_submissions
      where status = 'submitted' and submitted_at >= now() - interval '7 days'
    ),
    'friendships_accepted', (select count(*) from public.friendships where status = 'accepted'),
    'messages_7d', (select count(*) from public.messages where created_at >= now() - interval '7 days')
  ) into result;
  return result;
end $$;

-- Member list for approval management: email, note and status. Nothing about learning or messages.
create or replace function public.admin_list_members()
returns table (email text, note text, approved boolean, added_at timestamptz)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'administrators only';
  end if;
  return query
    select a.email, a.note, a.revoked_at is null, a.added_at
    from public.allowed_emails a
    order by a.added_at desc;
end $$;

-- Approves (true) or revokes (false) a member by email.
create or replace function public.admin_set_member(p_email text, p_approved boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  e text := lower(trim(p_email));
begin
  if not public.is_admin() then
    raise exception 'administrators only';
  end if;
  if e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(e) > 254 then
    raise exception 'invalid email';
  end if;

  insert into public.allowed_emails (email, note, revoked_at)
  values (e, 'added by administrator', case when p_approved then null else now() end)
  on conflict (email) do update
    set revoked_at = case when p_approved then null else now() end;
end $$;

revoke all on function public.is_admin() from anon;
revoke all on function public.admin_overview() from anon;
revoke all on function public.admin_list_members() from anon;
revoke all on function public.admin_set_member(text, boolean) from anon;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.admin_overview() to authenticated;
grant execute on function public.admin_list_members() to authenticated;
grant execute on function public.admin_set_member(text, boolean) to authenticated;
