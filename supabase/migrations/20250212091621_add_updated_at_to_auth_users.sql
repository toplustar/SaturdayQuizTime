DROP VIEW IF EXISTS public.auth_users;

CREATE VIEW public.auth_users AS
SELECT
  users.id,
  users.phone,
  users.email,
  users.created_at,
  users.updated_at
FROM
  auth.users
WHERE
  users.deleted_at IS NULL;