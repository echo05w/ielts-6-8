-- 0010: publish new messages to Supabase Realtime.
-- Realtime respects row-level security, so each subscriber only receives messages for conversations they belong to.
-- Skipped automatically where the realtime publication does not exist (for example the local test database).

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages'
     )
  then
    alter publication supabase_realtime add table public.messages;
  end if;
end $$;
