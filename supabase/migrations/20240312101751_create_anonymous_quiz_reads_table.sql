create table public.anonymous_quiz_reads (
    id uuid not null primary key default uuid_generate_v4(),
    anonymous_user_id uuid references public.anonymous_users,
    edition text not null
);

alter table public.anonymous_quiz_reads enable row level security;
