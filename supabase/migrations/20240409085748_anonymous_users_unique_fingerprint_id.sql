ALTER TABLE public.anonymous_users
ADD CONSTRAINT unique_fingerprint_id UNIQUE (fingerprint_id);