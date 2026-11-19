-- 0007: one-to-one messaging between accepted friends.
-- Only conversation participants can read or write messages.
-- Sending requires an accepted, unblocked friendship with the other participant.

create table if not exists public.conversations (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now()
);

create table if not exists public.conversation_members (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id         uuid not null references public.user_profiles(id) on delete cascade,
  last_read_at    timestamptz not null default 'epoch',
  primary key (conversation_id, user_id)
);

create table if not exists public.messages (
  id              uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id       uuid not null references public.user_profiles(id) on delete cascade,
  body            text not null check (char_length(body) between 1 and 2000),
  created_at      timestamptz not null default now()
);
create index if not exists messages_conv_time on public.messages (conversation_id, created_at);

alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;

create or replace function public.is_conversation_member(conv uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.conversation_members m
    where m.conversation_id = conv and m.user_id = auth.uid()
  );
$$;

-- Participants can read their conversations; nobody can write them directly (see start_conversation).
drop policy if exists conversations_select_member on public.conversations;
create policy conversations_select_member on public.conversations
  for select using (public.is_member() and public.is_conversation_member(id));

drop policy if exists conv_members_select on public.conversation_members;
create policy conv_members_select on public.conversation_members
  for select using (public.is_member() and public.is_conversation_member(conversation_id));

-- A participant may only update their own read marker.
drop policy if exists conv_members_mark_read on public.conversation_members;
create policy conv_members_mark_read on public.conversation_members
  for update using (public.is_member() and user_id = auth.uid())
  with check (public.is_member() and user_id = auth.uid());

drop policy if exists messages_select_member on public.messages;
create policy messages_select_member on public.messages
  for select using (public.is_member() and public.is_conversation_member(conversation_id));

drop policy if exists messages_insert_participant on public.messages;
create policy messages_insert_participant on public.messages
  for insert with check (
    public.is_member()
    and sender_id = auth.uid()
    and public.is_conversation_member(conversation_id)
    and exists (
      select 1 from public.conversation_members other
      where other.conversation_id = messages.conversation_id
        and other.user_id <> auth.uid()
        and public.are_friends(auth.uid(), other.user_id)
        and not public.is_blocked_between(auth.uid(), other.user_id)
    )
  );

-- Opens (or returns the existing) conversation with an accepted, unblocked friend.
create or replace function public.start_conversation(p_friend uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  me uuid := auth.uid();
  conv uuid;
begin
  if not public.is_member() then
    raise exception 'not an approved member';
  end if;
  if p_friend = me or not public.are_friends(me, p_friend) or public.is_blocked_between(me, p_friend) then
    raise exception 'you can only message accepted friends';
  end if;

  select c.id into conv
  from public.conversations c
  where exists (select 1 from public.conversation_members a where a.conversation_id = c.id and a.user_id = me)
    and exists (select 1 from public.conversation_members b where b.conversation_id = c.id and b.user_id = p_friend)
    and (select count(*) from public.conversation_members x where x.conversation_id = c.id) = 2
  limit 1;

  if conv is null then
    insert into public.conversations default values returning id into conv;
    insert into public.conversation_members (conversation_id, user_id) values (conv, me), (conv, p_friend);
  end if;
  return conv;
end $$;

-- The caller's conversations with the other person's name, the latest message and the unread count.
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
    p.display_name,
    p.username,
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
  left join lateral (
    select m.created_at, m.body from public.messages m
    where m.conversation_id = c.id
    order by m.created_at desc limit 1
  ) lm on true
  where public.is_member()
  order by lm.created_at desc nulls last;
$$;

revoke all on function public.start_conversation(uuid) from anon;
revoke all on function public.my_conversations() from anon;
grant execute on function public.start_conversation(uuid) to authenticated;
grant execute on function public.my_conversations() to authenticated;
