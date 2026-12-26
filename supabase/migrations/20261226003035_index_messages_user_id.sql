-- Add a covering index for the messages.user_id foreign key.
-- This is safe to apply repeatedly and does not change access semantics.
create index if not exists messages_user_id_idx
  on public.messages (user_id);
