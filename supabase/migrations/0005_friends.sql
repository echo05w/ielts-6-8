-- 0005: friends workflow.
-- Rules enforced in the database, not just in the UI:
--   * A request is created only by the requester, as pending (or as a block the requester sets).
--   * Only the addressee may accept or decline a pending request.
--   * Only the requester may cancel a pending request (done by deleting it).
--   * Either party may block; the blocker is recorded in blocked_by.
--   * Unblocking and removing a friend is done by deleting the row (by either party for removal,
--     by the blocker for unblocking).
-- Lookups return only public columns (username, display name, user id).

alter table public.friendships
  add column if not exists blocked_by uuid references public.user_profiles(id) on delete set null;

-- Replace the insert policy: pending requests, or a block the requester applies;
-- no request while the other person has a pending/accepted row in the other direction.
drop policy if exists friendships_request_insert on public.friendships;
create policy friendships_request_insert on public.friendships
  for insert with check (
    public.is_member()
    and requester_id = auth.uid()
    and requester_id <> addressee_id
    and (
      (status = 'pending' and blocked_by is null)
      or (status = 'blocked' and blocked_by = auth.uid())
    )
    and not public.is_blocked_between(requester_id, addressee_id)
    and not exists (
      select 1 from public.friendships f
      where f.requester_id = friendships.addressee_id
        and f.addressee_id = friendships.requester_id
    )
  );

-- Update policy: parties only (the guard trigger decides which changes are allowed).
drop policy if exists friendships_party_update on public.friendships;
create policy friendships_party_update on public.friendships
  for update using (public.is_member() and auth.uid() in (requester_id, addressee_id))
  with check (public.is_member() and auth.uid() in (requester_id, addressee_id));

create or replace function public.friendship_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  me uuid := auth.uid();
begin
  -- Administrative paths (SQL editor, service role) have no user context and are not restricted here.
  if me is null then
    return new;
  end if;

  if new.requester_id is distinct from old.requester_id
     or new.addressee_id is distinct from old.addressee_id then
    raise exception 'friendship parties cannot be changed';
  end if;

  if new.status = old.status then
    return new;
  end if;

  if old.status = 'pending' and new.status = 'accepted' and me = old.addressee_id then
    new.responded_at := now();
    return new;
  end if;

  if old.status = 'pending' and new.status = 'declined' and me = old.addressee_id then
    new.responded_at := now();
    return new;
  end if;

  if old.status <> 'blocked' and new.status = 'blocked' then
    new.blocked_by := me;
    new.responded_at := now();
    return new;
  end if;

  raise exception 'friendship change from % to % is not allowed', old.status, new.status;
end $$;

drop trigger if exists friendships_guard on public.friendships;
create trigger friendships_guard
  before update on public.friendships
  for each row execute function public.friendship_guard();

-- Find one approved member by exact username or invitation code. Returns public columns only.
create or replace function public.find_member(p_query text)
returns table (user_id uuid, username text, display_name text)
language sql
stable
security definer
set search_path = public
as $$
  select p.id, p.username, p.display_name
  from public.user_profiles p
  where public.is_member()
    and p.id <> auth.uid()
    and char_length(trim(p_query)) between 3 and 64
    and (lower(p.username) = lower(trim(p_query)) or p.invitation_code = lower(trim(p_query)))
  limit 1;
$$;

-- The caller's own friendship rows, with the other person's public name.
-- Blocked rows are shown only to the person who blocked (so the blocked person is not told).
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
    case when f.requester_id = auth.uid() then f.addressee_id else f.requester_id end,
    p.username,
    p.display_name,
    f.requester_id = auth.uid(),
    f.status,
    f.blocked_by = auth.uid()
  from public.friendships f
  join public.user_profiles p
    on p.id = case when f.requester_id = auth.uid() then f.addressee_id else f.requester_id end
  where public.is_member()
    and auth.uid() in (f.requester_id, f.addressee_id)
    and (f.status <> 'blocked' or f.blocked_by = auth.uid());
$$;

revoke all on function public.find_member(text) from anon;
revoke all on function public.my_friendships() from anon;
grant execute on function public.find_member(text) to authenticated;
grant execute on function public.my_friendships() to authenticated;
