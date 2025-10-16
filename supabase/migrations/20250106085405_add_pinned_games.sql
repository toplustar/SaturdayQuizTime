ALTER TABLE public.users
ADD COLUMN pinned_games TEXT[] DEFAULT '{}' NOT NULL;