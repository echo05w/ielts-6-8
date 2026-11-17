-- IELTS 6 -> 8: initial schema, allowlist membership and Row Level Security.
-- Apply with the Supabase CLI or paste into the SQL editor (in order).
-- Every table has RLS enabled. Access is granted only to approved members
-- (allowed_emails) and only to their own rows unless a policy says otherwise.

-- ---------------------------------------------------------------------------
-- Membership allowlist (private access model)
-- ---------------------------------------------------------------------------
create table if not exists public.allowed_emails (
  email        text primary key check (email = lower(email)),
  added_at     timestamptz not null default now(),
  revoked_at   timestamptz,
  note         text
);
alter table public.allowed_emails enable row level security;
-- No policies: only the service role (server-side admin code) can read or write this table.

create or replace function public.is_member()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.allowed_emails a
    where a.email = lower(auth.jwt() ->> 'email')
      and a.revoked_at is null
  );
$$;

-- ---------------------------------------------------------------------------
-- Profiles (one per approved learner)
-- ---------------------------------------------------------------------------
create table if not exists public.user_profiles (
  id              uuid primary key references auth.users(id) on delete cascade,
  username        text unique check (username ~ '^[a-z0-9_]{3,24}$'),
  display_name    text not null default '',
  avatar_url      text,
  bio             text check (char_length(bio) <= 280),
  target_band     numeric(2,1) not null default 8.0,
  role            text not null default 'learner' check (role in ('learner','admin')),
  programme_start date,
  invitation_code text unique,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
alter table public.user_profiles enable row level security;

drop policy if exists profiles_select_own on public.user_profiles;
create policy profiles_select_own on public.user_profiles
  for select using (public.is_member() and id = auth.uid());
drop policy if exists profiles_insert_own on public.user_profiles;
create policy profiles_insert_own on public.user_profiles
  for insert with check (public.is_member() and id = auth.uid() and role = 'learner');
drop policy if exists profiles_update_own on public.user_profiles;
create policy profiles_update_own on public.user_profiles
  for update using (public.is_member() and id = auth.uid())
  with check (public.is_member() and id = auth.uid() and role = 'learner');

-- Privacy settings: what friends may see. Everything defaults to private.
create table if not exists public.user_privacy_settings (
  user_id              uuid primary key references public.user_profiles(id) on delete cascade,
  share_programme_day  boolean not null default false,
  share_target_band    boolean not null default false,
  share_estimated_band boolean not null default false,
  share_streak         boolean not null default false,
  share_weekly_activity boolean not null default false,
  share_completion     boolean not null default false,
  share_skill_progress boolean not null default false,
  leaderboard_opt_in   boolean not null default false,
  updated_at           timestamptz not null default now()
);
alter table public.user_privacy_settings enable row level security;
drop policy if exists privacy_own on public.user_privacy_settings;
create policy privacy_own on public.user_privacy_settings
  for all using (public.is_member() and user_id = auth.uid())
  with check (public.is_member() and user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Curriculum (reference data, read-only for members)
-- ---------------------------------------------------------------------------
create table if not exists public.curriculum_days (
  day_number   int primary key check (day_number between 1 and 180),
  month_code   text not null,
  phase_name   text not null,
  phase_target_band text not null,
  day_kind     text not null check (day_kind in ('unit_study','review','revision','mock_exam','final_readiness')),
  source_book  text,
  unit_number  int,
  unit_title   text,
  section_refs jsonb not null default '{}'::jsonb,
  learning_objective text
);
alter table public.curriculum_days enable row level security;
drop policy if exists curriculum_read on public.curriculum_days;
create policy curriculum_read on public.curriculum_days
  for select using (public.is_member());

-- Each member's programme (their start date and any adaptive overrides).
create table if not exists public.user_programmes (
  user_id        uuid primary key references public.user_profiles(id) on delete cascade,
  start_date     date,
  current_day    int not null default 1 check (current_day between 1 and 180),
  updated_at     timestamptz not null default now()
);
alter table public.user_programmes enable row level security;
drop policy if exists programme_own on public.user_programmes;
create policy programme_own on public.user_programmes
  for all using (public.is_member() and user_id = auth.uid())
  with check (public.is_member() and user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Activity completions: explicit completion only (never "opened").
-- ---------------------------------------------------------------------------
create table if not exists public.activity_completions (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references public.user_profiles(id) on delete cascade,
  day_number     int not null references public.curriculum_days(day_number),
  activity       text not null check (activity in ('listening','reading','writing','speaking','vocabulary')),
  status         text not null default 'in_progress' check (status in ('in_progress','completed')),
  started_at     timestamptz not null default now(),
  completed_at   timestamptz,
  duration_seconds int check (duration_seconds is null or duration_seconds >= 0),
  score_objective numeric(5,2),
  unique (user_id, day_number, activity),
  check ((status = 'completed') = (completed_at is not null))
);
alter table public.activity_completions enable row level security;
drop policy if exists completions_own on public.activity_completions;
create policy completions_own on public.activity_completions
  for all using (public.is_member() and user_id = auth.uid())
  with check (public.is_member() and user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Writing submissions (drafts + submitted attempts). Private to the owner.
-- ---------------------------------------------------------------------------
create table if not exists public.writing_submissions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.user_profiles(id) on delete cascade,
  day_number   int references public.curriculum_days(day_number),
  task_type    text not null check (task_type in ('task1','task2')),
  prompt       text not null,
  prompt_source text not null default 'authored'
               check (prompt_source in ('book','authored','user')),
  body         text not null default '',
  word_count   int not null default 0 check (word_count >= 0),
  status       text not null default 'draft' check (status in ('draft','submitted')),
  submitted_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
alter table public.writing_submissions enable row level security;
drop policy if exists writing_own on public.writing_submissions;
create policy writing_own on public.writing_submissions
  for all using (public.is_member() and user_id = auth.uid())
  with check (public.is_member() and user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Friendships: request lifecycle and blocks.
-- ---------------------------------------------------------------------------
create table if not exists public.friendships (
  id           uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.user_profiles(id) on delete cascade,
  addressee_id uuid not null references public.user_profiles(id) on delete cascade,
  status       text not null default 'pending' check (status in ('pending','accepted','declined','cancelled','blocked')),
  created_at   timestamptz not null default now(),
  responded_at timestamptz,
  check (requester_id <> addressee_id),
  unique (requester_id, addressee_id)
);
alter table public.friendships enable row level security;

-- True when either learner has blocked the other (a block row exists in either direction).
create or replace function public.is_blocked_between(a uuid, b uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.friendships f
    where f.status = 'blocked'
      and ((f.requester_id = a and f.addressee_id = b) or (f.requester_id = b and f.addressee_id = a))
  );
$$;

drop policy if exists friendships_party_select on public.friendships;
create policy friendships_party_select on public.friendships
  for select using (public.is_member() and auth.uid() in (requester_id, addressee_id));
-- A blocked learner cannot send new requests; a block in either direction stops them.
drop policy if exists friendships_request_insert on public.friendships;
create policy friendships_request_insert on public.friendships
  for insert with check (
    public.is_member()
    and requester_id = auth.uid()
    and status = 'pending'
    and not public.is_blocked_between(requester_id, addressee_id)
  );
drop policy if exists friendships_party_update on public.friendships;
create policy friendships_party_update on public.friendships
  for update using (public.is_member() and auth.uid() in (requester_id, addressee_id))
  with check (public.is_member() and auth.uid() in (requester_id, addressee_id));
drop policy if exists friendships_party_delete on public.friendships;
create policy friendships_party_delete on public.friendships
  for delete using (public.is_member() and auth.uid() in (requester_id, addressee_id));

-- Helper for other policies: are two learners accepted friends (and neither blocked)?
create or replace function public.are_friends(a uuid, b uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.friendships f
    where f.status = 'accepted'
      and ((f.requester_id = a and f.addressee_id = b) or (f.requester_id = b and f.addressee_id = a))
  );
$$;

-- Friends never read user_profiles rows directly (that would expose invitation codes
-- and roles). They read only the share-approved columns through friend_cards below.

-- Only share-approved progress is visible to accepted friends.
create or replace view public.friend_cards
with (security_invoker = false) as
select
  p.id as user_id,
  p.display_name,
  p.avatar_url,
  p.username,
  case when s.share_target_band then p.target_band end as target_band,
  case when s.share_programme_day then pr.current_day end as programme_day
from public.user_profiles p
join public.user_privacy_settings s on s.user_id = p.id
left join public.user_programmes pr on pr.user_id = p.id
where public.is_member()
  and (p.id = auth.uid() or public.are_friends(auth.uid(), p.id));

revoke all on public.friend_cards from anon;
grant select on public.friend_cards to authenticated;

-- ---------------------------------------------------------------------------
-- updated_at maintenance
-- ---------------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists user_profiles_touch on public.user_profiles;
create trigger user_profiles_touch before update on public.user_profiles
  for each row execute function public.touch_updated_at();
drop trigger if exists writing_touch on public.writing_submissions;
create trigger writing_touch before update on public.writing_submissions
  for each row execute function public.touch_updated_at();
drop trigger if exists programmes_touch on public.user_programmes;
create trigger programmes_touch before update on public.user_programmes
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Gate account creation: only allowlisted Google accounts may sign up.
-- Enable in Supabase: Authentication -> Hooks -> "Before user created" -> this function.
-- (Verify against the live project; not yet tested here.)
-- ---------------------------------------------------------------------------
create or replace function public.hook_before_user_created(event jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text := lower(event -> 'user' ->> 'email');
begin
  if v_email is null or not exists (
    select 1 from public.allowed_emails a
    where a.email = v_email and a.revoked_at is null
  ) then
    return jsonb_build_object(
      'error', jsonb_build_object(
        'http_code', 403,
        'message', 'This account is not approved for IELTS 6 to 8.'
      )
    );
  end if;
  return '{}'::jsonb;
end $$;

revoke all on function public.hook_before_user_created(jsonb) from public, anon, authenticated;
grant execute on function public.hook_before_user_created(jsonb) to supabase_auth_admin;

-- Create profile, privacy settings and programme rows when an approved account is created.
create or replace function public.handle_new_member()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.user_profiles (id, display_name, invitation_code)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    replace(gen_random_uuid()::text, '-', '')
  )
  on conflict (id) do nothing;
  insert into public.user_privacy_settings (user_id) values (new.id) on conflict do nothing;
  insert into public.user_programmes (user_id) values (new.id) on conflict do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_member();

