alter table public.users
add constraint fk_users_auth_users
foreign key (id)
references auth.users(id)
on delete cascade;

create table public.premium_users (
    id uuid not null primary key references public.users on delete cascade,
    active boolean not null default true,
    team_name text not null,
    stripe_customer_id text not null unique
);

alter table public.premium_users enable row level security;

create policy "Can view own user data."
on public.premium_users
for select
using (auth.uid() = id);

create policy "Can update own user data."
on public.premium_users
for update
using (auth.uid() = id);
