-- Only the trusted Edge Function (service_role) can create or change 3D tasks.
-- Client sessions may read only tasks owned by auth.uid(); this prevents quota spoofing.
REVOKE INSERT, UPDATE, DELETE ON TABLE public.three_d_tasks FROM authenticated;
GRANT SELECT ON TABLE public.three_d_tasks TO authenticated;

DROP POLICY IF EXISTS three_d_tasks_insert_own ON public.three_d_tasks;
DROP POLICY IF EXISTS three_d_tasks_update_own ON public.three_d_tasks;
DROP POLICY IF EXISTS three_d_tasks_delete_own ON public.three_d_tasks;

COMMENT ON TABLE public.three_d_tasks IS
  'Private owner-scoped generation tasks. Authenticated clients may only read their own tasks; Edge Functions using service_role create and update task state to protect the shared provider quota.';
