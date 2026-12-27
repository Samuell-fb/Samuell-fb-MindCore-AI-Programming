-- Global serialization and daily cap for the single server-side HF_TOKEN.
-- This prevents one MindCore account from exhausting the quota shared by all users.
CREATE TABLE IF NOT EXISTS public.three_d_quota_lock (
  slot text PRIMARY KEY CHECK (slot = 'hf-token'),
  task_id uuid,
  locked_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.three_d_quota_lock (slot,task_id)
VALUES ('hf-token',NULL)
ON CONFLICT (slot) DO NOTHING;

ALTER TABLE public.three_d_quota_lock ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.three_d_quota_lock FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.three_d_quota_lock TO service_role;

CREATE OR REPLACE FUNCTION public.claim_three_d_quota(p_task_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  daily_count integer;
BEGIN
  SELECT count(*) INTO daily_count
  FROM public.three_d_tasks
  WHERE created_at >= now() - interval '24 hours'
    AND status <> 'cancelled';
  IF daily_count > 3 THEN
    RETURN 'daily_limit';
  END IF;

  UPDATE public.three_d_quota_lock q
  SET task_id = p_task_id, locked_at = now()
  WHERE q.slot = 'hf-token'
    AND (
      q.task_id IS NULL
      OR q.locked_at < now() - interval '30 minutes'
      OR NOT EXISTS (
        SELECT 1 FROM public.three_d_tasks t
        WHERE t.id = q.task_id
          AND t.status IN ('submitting','queued','running')
      )
    );

  IF FOUND THEN
    RETURN 'claimed';
  END IF;
  RETURN 'busy';
END;
$$;

CREATE OR REPLACE FUNCTION public.touch_three_d_quota(p_task_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.three_d_quota_lock
  SET locked_at = now()
  WHERE slot = 'hf-token' AND task_id = p_task_id;
  RETURN FOUND;
END;
$$;

CREATE OR REPLACE FUNCTION public.release_three_d_quota(p_task_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.three_d_quota_lock
  SET task_id = NULL, locked_at = now()
  WHERE slot = 'hf-token' AND task_id = p_task_id;
  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_three_d_quota(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.touch_three_d_quota(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.release_three_d_quota(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_three_d_quota(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.touch_three_d_quota(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.release_three_d_quota(uuid) TO service_role;

COMMENT ON TABLE public.three_d_quota_lock IS
  'Single global lock for the Hugging Face API token shared by MindCore 3D tasks.';
