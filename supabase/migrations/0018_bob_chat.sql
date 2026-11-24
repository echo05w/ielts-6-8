-- 0018: Bob the Cat chat assistant.
-- Chat messages are NOT stored. Only a counter row per message is kept (kind = 'chat', no text) so the daily limit can be enforced.

alter table public.ai_feedback drop constraint if exists ai_feedback_kind_check;
alter table public.ai_feedback
  add constraint ai_feedback_kind_check check (kind in ('writing', 'speaking', 'vocabulary', 'chat'));
