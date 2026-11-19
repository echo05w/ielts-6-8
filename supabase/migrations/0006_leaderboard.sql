-- 0006: friends-only leaderboard.
-- Returns aggregate study habits only, for the caller and accepted friends who opted in.
-- Ranking never uses an estimated IELTS band. No individual activity rows are exposed.

create or replace function public.friend_leaderboard()
returns table (
  user_id uuid,
  display_name text,
  username text,
  is_me boolean,
  active_days_7 int,
  sessions_completed int,
  full_days int,
  words_learned int
)
language sql
stable
security definer
set search_path = public
as $$
  with eligible as (
    select auth.uid() as id
    where public.is_member()
      and exists (select 1 from public.user_privacy_settings s where s.user_id = auth.uid() and s.leaderboard_opt_in)
    union
    select f.other_id
    from public.my_friendships() f
    join public.user_privacy_settings s on s.user_id = f.other_id
    where f.status = 'accepted' and s.leaderboard_opt_in and public.is_member()
  ),
  completions as (
    select c.user_id, c.day_number, c.activity, c.status, c.completed_at
    from public.activity_completions c
    join eligible e on e.id = c.user_id
    where c.status = 'completed'
  ),
  per_day as (
    select user_id, day_number, count(distinct activity) as acts
    from completions
    group by user_id, day_number
  )
  select
    e.id,
    p.display_name,
    p.username,
    e.id = auth.uid(),
    coalesce((
      select count(distinct (c.completed_at at time zone 'UTC')::date)::int
      from completions c
      where c.user_id = e.id and c.completed_at >= now() - interval '7 days'
    ), 0),
    coalesce((select count(*)::int from completions c where c.user_id = e.id), 0),
    coalesce((select count(*)::int from per_day d where d.user_id = e.id and d.acts = 5), 0),
    coalesce((select count(*)::int from public.user_vocabulary v where v.user_id = e.id and v.status = 'learned'), 0)
  from eligible e
  join public.user_profiles p on p.id = e.id;
$$;

revoke all on function public.friend_leaderboard() from anon;
grant execute on function public.friend_leaderboard() to authenticated;
