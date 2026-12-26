-- Keep the auto-RLS event trigger but remove its RPC/API execution grants.
-- The function is owned by postgres and remains callable by the event-trigger
-- mechanism; client roles and service_role do not need direct EXECUTE access.
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable()
  FROM PUBLIC, anon, authenticated, service_role;
