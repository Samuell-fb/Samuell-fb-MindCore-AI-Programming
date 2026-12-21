-- Revoke anonymous API access to private plugin metadata.
REVOKE ALL ON TABLE public.plugins FROM anon;
