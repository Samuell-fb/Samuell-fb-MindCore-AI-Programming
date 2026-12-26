-- Persist conversation attachment links and extracted text without exposing files across accounts.
ALTER TABLE public.user_files
  ADD COLUMN IF NOT EXISTS conversation_id uuid,
  ADD COLUMN IF NOT EXISTS message_id uuid,
  ADD COLUMN IF NOT EXISTS extracted_text text;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'user_files_conversation_id_fkey') THEN
    ALTER TABLE public.user_files
      ADD CONSTRAINT user_files_conversation_id_fkey
      FOREIGN KEY (conversation_id) REFERENCES public.conversations(id) ON DELETE SET NULL;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'user_files_message_id_fkey') THEN
    ALTER TABLE public.user_files
      ADD CONSTRAINT user_files_message_id_fkey
      FOREIGN KEY (message_id) REFERENCES public.messages(id) ON DELETE SET NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS user_files_conversation_created_idx ON public.user_files (conversation_id, created_at DESC);
CREATE INDEX IF NOT EXISTS user_files_message_idx ON public.user_files (message_id);
CREATE INDEX IF NOT EXISTS messages_conversation_created_idx ON public.messages (conversation_id, created_at);

COMMENT ON COLUMN public.user_files.extracted_text IS
  'Private, bounded text extraction used to restore supported chat attachment context; never exposed outside owner RLS.';
