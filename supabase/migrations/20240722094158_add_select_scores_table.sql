create table
  public.select_scores (
    id uuid not null default uuid_generate_v4 (),
    handle text not null,
    user_id uuid null,
    anonymous_user_id uuid null,
    score smallint not null,
    submitted boolean not null default false,
    created_at timestamp with time zone null default current_timestamp,
    updated_at timestamp with time zone null default current_timestamp,
    questions jsonb not null,
    constraint select_scores_pkey primary key (id),
    constraint public_select_scores_anonymous_user_id_fkey foreign key (anonymous_user_id) references anonymous_users (id) on delete cascade,
    constraint public_select_scores_user_id_fkey foreign key (user_id) references users (id) on delete cascade,
    constraint select_scores_score_check check ((score >= 0)),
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
    constraint check_questions check (
      jsonb_matches_schema (
        '{
            "type": "array",
            "items": {
                "anyOf": [
                    {"type": "number"},
                    {"type": "null"}
                ]
            }
        }'::json,
        questions
      )
    )
  );

create index if not exists select_scores_anonymous_user_id_idx on public.select_scores using btree (anonymous_user_id);

create index if not exists select_scores_user_id_idx on public.select_scores using btree (user_id);

create index if not exists select_scores_handle_idx on public.select_scores using btree (handle);

create unique index select_scores_handle_user_id_unique on public.select_scores using btree (handle, user_id)
where
  (user_id is not null);

create unique index select_scores_handle_anonymous_user_id_unique on public.select_scores using btree (handle, anonymous_user_id)
where
  (anonymous_user_id is not null);

create trigger on_public_select_scores_updated before
update on select_scores for each row
execute function moddatetime ('updated_at');