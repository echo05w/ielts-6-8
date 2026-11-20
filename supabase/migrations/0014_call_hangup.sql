-- 0014: hang-up signal for one-to-one calls.
-- When one person ends a call, the other is told with a 'bye' signal instead of waiting for WebRTC to time out
-- (which showed the misleading "your network may block audio" message). Same RLS as the other signal kinds.

alter table public.room_signals drop constraint if exists room_signals_kind_check;
alter table public.room_signals
  add constraint room_signals_kind_check check (kind in ('offer','answer','ice','bye'));
