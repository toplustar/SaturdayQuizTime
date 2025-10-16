create table public.mini_crossword_scores (
    id uuid not null primary key default uuid_generate_v4(),
    edition text not null,
    user_id uuid references public.users,
    anonymous_user_id uuid references public.anonymous_users,
    seconds smallint not null check (seconds > 0),
    grid_size text not null,
    hints_taken boolean not null,
    constraint at_least_one_fk_not_null check (
        (user_id is not null and anonymous_user_id is null) or
        (user_id is null and anonymous_user_id is not null)
    )
);

create index if not exists mini_crossword_scores_anonymous_user_id_idx on public.mini_crossword_scores using btree (anonymous_user_id);

create index if not exists mini_crossword_scores_user_id_idx on public.mini_crossword_scores using btree (user_id);
