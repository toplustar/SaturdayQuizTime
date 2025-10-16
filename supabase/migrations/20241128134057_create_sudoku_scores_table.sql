create type public_sudoku_scores_difficulty_type as enum ('easy', 'medium', 'hard');

create table
  public.sudoku_scores (
    id uuid not null default uuid_generate_v4 (),
    edition text not null,
    user_id uuid null,
    anonymous_user_id uuid null,
    seconds smallint not null,
    difficulty public.public_sudoku_scores_difficulty_type not null,
    hints_taken boolean not null,
    created_at timestamp with time zone null default current_timestamp,
    updated_at timestamp with time zone null default current_timestamp,
    constraint sudoku_scores_pkey primary key (id),
    constraint public_sudoku_scores_anonymous_user_id_fkey foreign key (anonymous_user_id) references anonymous_users (id) on delete cascade,
    constraint public_sudoku_scores_user_id_fkey foreign key (user_id) references users (id) on delete cascade,
    constraint sudoku_scores_seconds_check check ((seconds > 0)),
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
    )
  );

create index if not exists sudoku_scores_anonymous_user_id_idx on public.sudoku_scores using btree (anonymous_user_id);

create index if not exists sudoku_scores_user_id_idx on public.sudoku_scores using btree (user_id);

create trigger on_public_sudoku_scores_updated before
update on sudoku_scores for each row
execute function moddatetime ('updated_at');
