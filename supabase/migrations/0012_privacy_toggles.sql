-- 0012: privacy toggles for what other members see (display name, username, study streak).
--
-- Every place another member can see your name goes through the same rule (shown_name below):
--   friend_cards, find_member, my_friendships, my_conversations, friend_leaderboard.
-- You always see your own values. When the display name is hidden, others see "@username" if that is
-- shared, otherwise "A learner". When the username is hidden, it is null for others and people can no
-- longer find you by it (find_member then matches the invitation code only).
--
-- Display name and username default to shown, which keeps the behaviour of earlier migrations
-- (they were always visible to friends). The streak keeps its existing default: private.

alter table public.user_privacy_settings
  add column if not exists share_display_name boolean not null default true,
  add column if not exists share_username     boolean not null default true;

-- Pure function: no table access, so it is safe for any role to execute.
create or replace function public.shown_name(
  p_display_name text, p_username text, p_share_name boolean, p_share_username boolean, p_is_self boolean
) returns text
language sql
immutable
set search_path = public
as $$
  select case
    when p_is_self then coalesce(nullif(p_display_name, ''), p_username, 'You')
    when coalesce(p_share_name, true) and nullif(p_display_name, '') is not null then p_display_name
    when coalesce(p_share_username, true) and p_username is not null then '@' || p_username
    else 'A learner'
  end;
$$;

-- friend_cards: same columns as before (create or replace view may only append), plus study_streak.
-- display_name / username are null when hidden; the app shows a fallback label.
-- study_streak = consecutive UTC days with a completed activity, ending today or yesterday (UTC).
create or replace view public.friend_cards
with (security_invoker = false) as
select
  p.id as user_id,
  case when p.id = auth.uid() or s.share_display_name then p.display_name end as display_name,
  p.avatar_url,
  case when p.id = auth.uid() or s.share_username then p.username end as username,
  case when s.share_target_band then p.target_band end as target_band,
  case when s.share_programme_day then pr.current_day end as programme_day,
  case when s.share_streak then coalesce((
    with days as (
      select distinct (c.completed_at at time zone 'UTC')::date as d
      from public.activity_completions c
      where c.user_id = p.id and c.status = 'completed' and c.completed_at is not null
    ),
    islands as (
      select d, d - (row_number() over (order by d))::int as grp from days
    ),
    latest as (
      select grp from islands
      where d >= (now() at time zone 'UTC')::date - 1
      order by d desc limit 1
    )
    select count(*)::int from islands where grp = (select grp from latest)
  ), 0) end as study_streak
from public.user_profiles p
join public.user_privacy_settings s on s.user_id = p.id
left join public.user_programmes pr on pr.user_id = p.id
where public.is_member()
  and (p.id = auth.uid() or public.are_friends(auth.uid(), p.id));

revoke all on public.friend_cards from anon;
grant select on public.friend_cards to authenticated;

-- find_member: a hidden username can no longer be searched; the invitation code always works.
create or replace function public.find_member(p_query text)
returns table (user_id uuid, username text, display_name text)
language sql
stable
security definer
set search_path = public
as $$
  select
    p.id,
    case when coalesce(s.share_username, true) then p.username end,
    public.shown_name(p.display_name, p.username, s.share_display_name, s.share_username, false)
  from public.user_profiles p
  left join public.user_privacy_settings s on s.user_id = p.id
  where public.is_member()
    and p.id <> auth.uid()
    and char_length(trim(p_query)) between 3 and 64
    and (
      (coalesce(s.share_username, true) and lower(p.username) = lower(trim(p_query)))
      or p.invitation_code = lower(trim(p_query))
    )
  limit 1;
$$;

create or replace function public.my_friendships()
returns table (
  friendship_id uuid,
  other_id uuid,
  other_username text,
  other_display_name text,
  i_am_requester boolean,
  status text,
  i_blocked boolean
)
language sql
stable
security definer
set search_path = public
as $$
  select
    f.id,
    p.id,
    case when coalesce(s.share_username, true) then p.username end,
    public.shown_name(p.display_name, p.username, s.share_display_name, s.share_username, false),
    f.requester_id = auth.uid(),
    f.status,
    f.blocked_by = auth.uid()
  from public.friendships f
  join public.user_profiles p
    on p.id = case when f.requester_id = auth.uid() then f.addressee_id else f.requester_id end
  left join public.user_privacy_settings s on s.user_id = p.id
  where public.is_member()
    and auth.uid() in (f.requester_id, f.addressee_id)
    and (f.status <> 'blocked' or f.blocked_by = auth.uid());
$$;

create or replace function public.my_conversations()
returns table (
  conversation_id uuid,
  other_id uuid,
  other_display_name text,
  other_username text,
  last_message_at timestamptz,
  last_message_body text,
  unread_count int
)
language sql
stable
security definer
set search_path = public
as $$
  select
    c.id,
    other.user_id,
    public.shown_name(p.display_name, p.username, s.share_display_name, s.share_username, false),
    case when coalesce(s.share_username, true) then p.username end,
    lm.created_at,
    lm.body,
    coalesce((
      select count(*)::int from public.messages m
      where m.conversation_id = c.id
        and m.sender_id <> auth.uid()
        and m.created_at > me.last_read_at
    ), 0)
  from public.conversations c
  join public.conversation_members me on me.conversation_id = c.id and me.user_id = auth.uid()
  join public.conversation_members other on other.conversation_id = c.id and other.user_id <> auth.uid()
  join public.user_profiles p on p.id = other.user_id
  left join public.user_privacy_settings s on s.user_id = p.id
  left join lateral (
    select m.created_at, m.body from public.messages m
    where m.conversation_id = c.id
    order by m.created_at desc limit 1
  ) lm on true
  where public.is_member()
  order by lm.created_at desc nulls last;
$$;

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
    public.shown_name(p.display_name, p.username, s.share_display_name, s.share_username, e.id = auth.uid()),
    case when e.id = auth.uid() or coalesce(s.share_username, true) then p.username end,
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
  join public.user_profiles p on p.id = e.id
  left join public.user_privacy_settings s on s.user_id = e.id;
$$;

revoke all on function public.find_member(text) from anon;
revoke all on function public.my_friendships() from anon;
revoke all on function public.my_conversations() from anon;
revoke all on function public.friend_leaderboard() from anon;
grant execute on function public.find_member(text) to authenticated;
grant execute on function public.my_friendships() to authenticated;
grant execute on function public.my_conversations() to authenticated;
grant execute on function public.friend_leaderboard() to authenticated;
