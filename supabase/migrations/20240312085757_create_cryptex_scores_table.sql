create table public.cryptex_scores (
    id uuid not null primary key default uuid_generate_v4(),
    edition text not null,
    user_id uuid references public.users,
    anonymous_user_id uuid references public.anonymous_users,
    seconds smallint not null check (seconds > 0),
    moves smallint not null check (moves > 0),
    hints_taken boolean not null,
    constraint at_least_one_fk_not_null check (
        (user_id is not null and anonymous_user_id is null) or
        (user_id is null and anonymous_user_id is not null)
    )
);

alter table public.cryptex_scores enable row level security;

create policy "Can view own user data."
on public.cryptex_scores
for select
using (auth.uid() = user_id);

create policy "Can update own user data."
on public.cryptex_scores
for update
using (auth.uid() = user_id);
