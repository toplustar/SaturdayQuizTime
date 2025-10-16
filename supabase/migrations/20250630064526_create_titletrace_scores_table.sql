create table
  public.titletrace_scores (
    id uuid not null default extensions.uuid_generate_v4 (),
    edition text not null,
    user_id uuid null,
    anonymous_user_id uuid null,
    clues_revealed smallint not null,
    created_at timestamp with time zone null default current_timestamp,
    updated_at timestamp with time zone null default current_timestamp,
    solved boolean null,
    letters_revealed smallint null,
    constraint titletrace_scores_pkey primary key (id),
    constraint titletrace_scores_anonymous_user_id_fkey foreign key (anonymous_user_id) references anonymous_users (id) on delete cascade,
    constraint titletrace_scores_user_id_fkey foreign key (user_id) references users (id) on delete cascade,
    constraint at_least_one_fk_not_null check (
      (
        (
          (user_id is not null)
          and (anonymous_user_id is null)
        )
        or (
          (user_id is null)
          and (anonymous_user_id is not null)
        )
      )
    ),
    constraint titletrace_scores_clues_revealed_check check ((clues_revealed >= 0))
  ) tablespace pg_default;

create index if not exists titletrace_scores_anonymous_user_id_idx on public.titletrace_scores using btree (anonymous_user_id) tablespace pg_default;

create index if not exists titletrace_scores_user_id_idx on public.titletrace_scores using btree (user_id) tablespace pg_default;