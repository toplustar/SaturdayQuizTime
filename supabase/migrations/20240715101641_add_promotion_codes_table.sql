CREATE TABLE public.promotion_codes (
    id uuid NOT NULL primary key default uuid_generate_v4(),
    created_at timestamp with time zone NOT NULL default current_timestamp,
    used_at timestamp with time zone,
    email text NOT NULL,
    session_id text NOT NULL,
    code text NOT NULL
);
