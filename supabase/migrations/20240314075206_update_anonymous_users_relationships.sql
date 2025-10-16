alter table public.users drop column anonymous_user_id;

alter table public.anonymous_users
add column user_id uuid
references public.users
on delete cascade;