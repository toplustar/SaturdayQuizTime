create table public.anonymous_puzzle_reads (
    id uuid not null primary key default uuid_generate_v4(),
    anonymous_user_id uuid references public.anonymous_users,
    edition text not null,
    puzzle_id text not null
);

alter table public.anonymous_puzzle_reads enable row level security;
