-- 0020: profile avatars.
-- user_profiles.avatar_url already exists (0001) and friend_cards already exposes it to accepted friends.
-- Allowed values: null, 'preset:<id>' (illustrated avatars drawn in the app), or a small JPEG data address
-- (the learner uploaded a photo and ticked that they have the right to use it).
-- Web addresses are not allowed, so a profile can never make friends' browsers load an image from another site.
-- avatar_rights_at records when the learner confirmed the right to use an uploaded photo.

alter table public.user_profiles add column if not exists avatar_rights_at timestamptz;

alter table public.user_profiles drop constraint if exists user_profiles_avatar_format;
alter table public.user_profiles
  add constraint user_profiles_avatar_format check (
    avatar_url is null
    or avatar_url ~ '^preset:[a-z0-9]{1,16}$'
    or (char_length(avatar_url) <= 40000 and avatar_url ~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$')
  ) not valid;
