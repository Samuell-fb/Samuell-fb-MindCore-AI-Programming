-- Persistent, owner-scoped 3D generation tasks using the configured HF_TOKEN.
-- The token remains server-side; each task and its result are owned by one MindCore user.
ALTER TABLE public.user_files
  ADD CONSTRAINT user_files_id_user_id_key UNIQUE (id, user_id);

CREATE TABLE IF NOT EXISTS public.three_d_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id uuid,
  source_file_id uuid,
  result_file_id uuid,
  model_id text NOT NULL CHECK (model_id IN ('microsoft/TRELLIS.2','tencent/Hunyuan3D-2.1')),
  api_name text,
  session_hash text UNIQUE,
  prompt text NOT NULL DEFAULT '' CHECK (char_length(prompt) <= 3000),
  status text NOT NULL DEFAULT 'submitting'
    CHECK (status IN ('submitting','queued','running','succeeded','failed','cancelled')),
  progress text NOT NULL DEFAULT 'Preparando solicitud.',
  error_message text CHECK (error_message IS NULL OR char_length(error_message) <= 1000),
  input_summary jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  CONSTRAINT three_d_tasks_id_user_id_key UNIQUE (id, user_id),
  CONSTRAINT three_d_tasks_project_owner_fkey
    FOREIGN KEY (project_id, user_id)
    REFERENCES public.projects (id, user_id)
    ON DELETE SET NULL (project_id),
  CONSTRAINT three_d_tasks_source_file_owner_fkey
    FOREIGN KEY (source_file_id, user_id)
    REFERENCES public.user_files (id, user_id)
    ON DELETE SET NULL (source_file_id),
  CONSTRAINT three_d_tasks_result_file_owner_fkey
    FOREIGN KEY (result_file_id, user_id)
    REFERENCES public.user_files (id, user_id)
    ON DELETE SET NULL (result_file_id)
);

ALTER TABLE public.three_d_tasks ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.three_d_tasks TO authenticated;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname='public' AND tablename='three_d_tasks' AND policyname='three_d_tasks_select_own'
  ) THEN
    CREATE POLICY three_d_tasks_select_own ON public.three_d_tasks
      FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname='public' AND tablename='three_d_tasks' AND policyname='three_d_tasks_insert_own'
  ) THEN
    CREATE POLICY three_d_tasks_insert_own ON public.three_d_tasks
      FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname='public' AND tablename='three_d_tasks' AND policyname='three_d_tasks_update_own'
  ) THEN
    CREATE POLICY three_d_tasks_update_own ON public.three_d_tasks
      FOR UPDATE TO authenticated
      USING ((SELECT auth.uid()) = user_id)
      WITH CHECK ((SELECT auth.uid()) = user_id);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname='public' AND tablename='three_d_tasks' AND policyname='three_d_tasks_delete_own'
  ) THEN
    CREATE POLICY three_d_tasks_delete_own ON public.three_d_tasks
      FOR DELETE TO authenticated USING ((SELECT auth.uid()) = user_id);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS three_d_tasks_user_created_idx
  ON public.three_d_tasks (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS three_d_tasks_active_idx
  ON public.three_d_tasks (status, created_at DESC)
  WHERE status IN ('submitting','queued','running');
CREATE INDEX IF NOT EXISTS three_d_tasks_project_created_idx
  ON public.three_d_tasks (user_id, project_id, created_at DESC);

COMMENT ON TABLE public.three_d_tasks IS
  'Private owner-scoped generation task history for MindCore 3D Studio. Tasks consume quota from the configured server-side Hugging Face token.';
COMMENT ON COLUMN public.three_d_tasks.session_hash IS
  'Opaque Gradio session identifier. Never expose the Hugging Face token or raw provider credentials.';
