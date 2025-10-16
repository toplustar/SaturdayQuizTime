-- 1. rename notify to notify_temp
ALTER TABLE public.users
RENAME COLUMN notify TO notify_temp;

-- 2. create a new notify column
CREATE TYPE public_users_notify_type AS ENUM ('phone', 'email');

ALTER TABLE public.users
ADD COLUMN notify public_users_notify_type;

-- 3. depending on notify_temp values, update notify
UPDATE public.users
SET notify = 'phone'
WHERE notify_temp = TRUE;

-- 4. remove notify_temp
ALTER TABLE public.users
DROP COLUMN notify_temp;