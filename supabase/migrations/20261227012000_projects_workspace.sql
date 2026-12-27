-- Project organization for persistent chat history.
-- All relationships are owner-scoped; deleting a project leaves its chats intact.
CREATE TABLE IF NOT EXISTS public.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 500),
  color text NOT NULL DEFAULT 'violet'
    CHECK (color IN ('violet','cyan','blue','green','orange')),
  is_archived boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT projects_id_user_id_key UNIQUE (id, user_id)
);

ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.projects TO authenticated;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'projects' AND policyname = 'projects_select_own'
  ) THEN
    CREATE POLICY projects_select_own ON public.projects
      FOR SELECT TO authenticated
      USING ((SELECT auth.uid()) = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'projects' AND policyname = 'projects_insert_own'
  ) THEN
    CREATE POLICY projects_insert_own ON public.projects
      FOR INSERT TO authenticated
      WITH CHECK ((SELECT auth.uid()) = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'projects' AND policyname = 'projects_update_own'
  ) THEN
    CREATE POLICY projects_update_own ON public.projects
      FOR UPDATE TO authenticated
      USING ((SELECT auth.uid()) = user_id)
      WITH CHECK ((SELECT auth.uid()) = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'projects' AND policyname = 'projects_delete_own'
  ) THEN
    CREATE POLICY projects_delete_own ON public.projects
      FOR DELETE TO authenticated
      USING ((SELECT auth.uid()) = user_id);
  END IF;
END $$;

ALTER TABLE public.conversations
  ADD COLUMN IF NOT EXISTS project_id uuid;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'conversations_project_owner_fkey'
      AND conrelid = 'public.conversations'::regclass
  ) THEN
    ALTER TABLE public.conversations
      ADD CONSTRAINT conversations_project_owner_fkey
      FOREIGN KEY (project_id, user_id)
      REFERENCES public.projects (id, user_id)
      ON DELETE SET NULL (project_id);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS projects_user_updated_idx
  ON public.projects (user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS conversations_user_project_updated_idx
  ON public.conversations (user_id, project_id, updated_at DESC);

COMMENT ON TABLE public.projects IS
  'Private user-owned project containers for organizing persistent MindCore conversations.';
COMMENT ON COLUMN public.conversations.project_id IS
  'Optional private project association. Composite foreign key enforces the same owner as the conversation.';
