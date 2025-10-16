DROP VIEW IF EXISTS public.auth_users;

CREATE VIEW public.auth_users AS
SELECT id, phone FROM auth.users;

REVOKE ALL ON public.auth_users FROM anon, authenticated;