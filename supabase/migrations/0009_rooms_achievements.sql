-- 0009: speaking rooms (one-to-one audio calls between friends), call signalling, shared achievements.
-- Calls are not recorded. Signalling rows are deleted after the recipient reads them.
-- Only room participants can read or write signalling for that room.

alter table public.user_privacy_settings
  add column if not exists share_achievements boolean not null default false;

create table if not exists public.speaking_rooms (
  id          uuid primary key default gen_random_uuid(),
  created_by  uuid not null references public.user_profiles(id) on delete cascade,
  created_at  timestamptz not null default now(),
  closed_at   timestamptz
);

create table if not exists public.speaking_room_participants (
  room_id     uuid not null references public.speaking_rooms(id) on delete cascade,
  user_id     uuid not null references public.user_profiles(id) on delete cascade,
  invited_at  timestamptz not null default now(),
  joined_at   timestamptz,
  left_at     timestamptz,
  primary key (room_id, user_id)
);

create table if not exists public.room_signals (
  id          bigserial primary key,
  room_id     uuid not null references public.speaking_rooms(id) on delete cascade,
  from_user   uuid not null references public.user_profiles(id) on delete cascade,
  to_user     uuid not null references public.user_profiles(id) on delete cascade,
  kind        text not null check (kind in ('offer','answer','ice')),
  payload     jsonb not null,
  created_at  timestamptz not null default now()
);
create index if not exists room_signals_to on public.room_signals (to_user, room_id);

create table if not exists public.user_achievements (
  user_id        uuid not null references public.user_profiles(id) on delete cascade,
  achievement_id text not null check (char_length(achievement_id) between 1 and 40),
  earned_at      timestamptz not null default now(),
  primary key (user_id, achievement_id)
);

alter table public.speaking_rooms enable row level security;
alter table public.speaking_room_participants enable row level security;
alter table public.room_signals enable row level security;
alter table public.user_achievements enable row level security;

-- Is the caller an active participant (joined or invited, not left) in this room?
create or replace function public.is_room_participant(room uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.speaking_room_participants p
    where p.room_id = room and p.user_id = auth.uid() and p.left_at is null
  ) and public.is_member();
$$;

drop policy if exists rooms_select on public.speaking_rooms;
create policy rooms_select on public.speaking_rooms
  for select using (public.is_member() and (created_by = auth.uid() or public.is_room_participant(id)));

drop policy if exists rooms_insert on public.speaking_rooms;
create policy rooms_insert on public.speaking_rooms
  for insert with check (public.is_member() and created_by = auth.uid());

drop policy if exists rooms_close on public.speaking_rooms;
create policy rooms_close on public.speaking_rooms
  for update using (public.is_member() and created_by = auth.uid())
  with check (public.is_member() and created_by = auth.uid());

drop policy if exists participants_select on public.speaking_room_participants;
create policy participants_select on public.speaking_room_participants
  for select using (public.is_member() and (user_id = auth.uid() or public.is_room_participant(room_id)));

-- The room creator can add themselves and accepted, unblocked friends. Nobody else can add people.
drop policy if exists participants_insert on public.speaking_room_participants;
create policy participants_insert on public.speaking_room_participants
  for insert with check (
    public.is_member()
    and exists (select 1 from public.speaking_rooms r where r.id = room_id and r.created_by = auth.uid())
    and (
      user_id = auth.uid()
      or (public.are_friends(auth.uid(), user_id) and not public.is_blocked_between(auth.uid(), user_id))
    )
  );

-- A participant updates only their own join/leave times.
drop policy if exists participants_update_self on public.speaking_room_participants;
create policy participants_update_self on public.speaking_room_participants
  for update using (public.is_member() and user_id = auth.uid())
  with check (public.is_member() and user_id = auth.uid());

drop policy if exists participants_delete on public.speaking_room_participants;
create policy participants_delete on public.speaking_room_participants
  for delete using (public.is_member() and user_id = auth.uid());

-- Signalling: a participant sends to another participant of the same room; the recipient reads and deletes it.
drop policy if exists signals_select_recipient on public.room_signals;
create policy signals_select_recipient on public.room_signals
  for select using (public.is_member() and to_user = auth.uid() and public.is_room_participant(room_id));

drop policy if exists signals_insert_participant on public.room_signals;
create policy signals_insert_participant on public.room_signals
  for insert with check (
    public.is_member()
    and from_user = auth.uid()
    and public.is_room_participant(room_id)
    and exists (
      select 1 from public.speaking_room_participants p
      where p.room_id = room_signals.room_id and p.user_id = room_signals.to_user and p.left_at is null
    )
  );

drop policy if exists signals_delete_recipient on public.room_signals;
create policy signals_delete_recipient on public.room_signals
  for delete using (public.is_member() and to_user = auth.uid());

-- Achievements: the learner's own copy, written by the app from saved activity.
drop policy if exists ach_select_own on public.user_achievements;
create policy ach_select_own on public.user_achievements
  for select using (public.is_member() and user_id = auth.uid());

drop policy if exists ach_insert_own on public.user_achievements;
create policy ach_insert_own on public.user_achievements
  for insert with check (public.is_member() and user_id = auth.uid());

drop policy if exists ach_delete_own on public.user_achievements;
create policy ach_delete_own on public.user_achievements
  for delete using (public.is_member() and user_id = auth.uid());

-- Achievements that friends are allowed to see (the owner switched sharing on).
create or replace function public.friend_achievements()
returns table (user_id uuid, achievement_id text, earned_at timestamptz)
language sql
stable
security definer
set search_path = public
as $$
  select ua.user_id, ua.achievement_id, ua.earned_at
  from public.user_achievements ua
  join public.user_privacy_settings s on s.user_id = ua.user_id and s.share_achievements
  where public.is_member()
    and exists (
      select 1 from public.my_friendships() f
      where f.status = 'accepted' and f.other_id = ua.user_id
    );
$$;

grant usage, select on sequence public.room_signals_id_seq to authenticated;

revoke all on function public.friend_achievements() from anon;
grant execute on function public.friend_achievements() to authenticated;
revoke all on function public.is_room_participant(uuid) from anon;
grant execute on function public.is_room_participant(uuid) to authenticated;
