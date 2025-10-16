create table
  public.moviematrix_scores (
    id uuid not null default uuid_generate_v4 (),
    edition text not null,
    user_id uuid null,
    anonymous_user_id uuid null,
    moves smallint not null check (moves > 0 AND moves <= 15),
    created_at timestamp with time zone null default current_timestamp,
    updated_at timestamp with time zone null default current_timestamp,
    constraint moviematrix_scores_pkey primary key (id),
    constraint public_moviematrix_scores_anonymous_user_id_fkey foreign key (anonymous_user_id) references anonymous_users (id) on delete cascade,
    constraint public_moviematrix_scores_user_id_fkey foreign key (user_id) references users (id) on delete cascade,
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

create index if not exists moviematrix_scores_anonymous_user_id_idx on public.moviematrix_scores using btree (anonymous_user_id);

create index if not exists moviematrix_scores_user_id_idx on public.moviematrix_scores using btree (user_id);

create trigger on_public_moviematrix_scores_updated before
update on moviematrix_scores for each row
execute function moddatetime ('updated_at');
