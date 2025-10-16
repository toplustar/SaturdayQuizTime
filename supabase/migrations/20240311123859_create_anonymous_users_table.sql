create table public.anonymous_users (
    id uuid not null primary key default uuid_generate_v4(),
    fingerprint_id text not null
);

alter table public.anonymous_users enable row level security;

alter table public.users
add column anonymous_user_id uuid
references public.anonymous_users(id);