-- Bootstrap the first administrator. Run ONCE in the Supabase SQL editor after
-- replacing the placeholder. Do not commit a real address to the repository.
--   1) insert the approved email (lower case)
--   2) sign in with Google once (the before-user-created hook allows the approved email)
--   3) promote the profile:
--      update public.user_profiles set role = 'admin'
--      where id = (select id from auth.users where email = '<ADMIN_EMAIL_LOWERCASE>');

insert into public.allowed_emails (email, note)
values ('<ADMIN_EMAIL_LOWERCASE>', 'administrator')
on conflict (email) do update set revoked_at = null;
