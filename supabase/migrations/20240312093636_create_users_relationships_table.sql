create table public.users_relationships (
    first_user_id uuid references public.users,
    second_user_id uuid references public.users,
    constraint unique_user_combination check (first_user_id != second_user_id),
    primary key (first_user_id, second_user_id)
);
create unique index unique_user_combination 
on public.users_relationships (
    least(first_user_id, second_user_id),
    greatest(first_user_id, second_user_id)
);

alter table public.users_relationships enable row level security;

create policy "Can view own user data."
on public.users_relationships
for select
using (auth.uid() = first_user_id or auth.uid() = second_user_id);

create policy "Can update own user data."
on public.users_relationships
for update
using (auth.uid() = first_user_id or auth.uid() = second_user_id);
