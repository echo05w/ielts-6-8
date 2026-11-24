-- Once-a-minute heartbeat for the bot's study timers.
-- Run this once in the Supabase SQL editor (not part of the numbered migrations because it needs the pg_cron and pg_net
-- extensions, which exist on Supabase but not in the local test database).
-- It calls a public, idempotent endpoint that only sends messages for timers that are already due.
-- To stop it:  select cron.unschedule('ielts-bot-tick');

create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.unschedule('ielts-bot-tick') where exists (select 1 from cron.job where jobname = 'ielts-bot-tick');

select cron.schedule(
  'ielts-bot-tick',
  '* * * * *',
  $$ select net.http_get(url := 'https://ielts-6-8.vercel.app/api/telegram/tick'); $$
);
