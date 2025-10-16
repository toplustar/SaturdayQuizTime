alter table public.users
add column notify boolean
not null default true;