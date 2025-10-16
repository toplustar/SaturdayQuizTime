create table public.puzzle_states (
    id uuid not null default uuid_generate_v4 (),
    edition text not null,
    puzzle_id text not null,
    lifecycle jsonb not null,
    game jsonb not null,
    user_id uuid null,
    anonymous_user_id uuid null,
    created_at timestamp with time zone null default current_timestamp,
    updated_at timestamp with time zone null default current_timestamp,
    constraint puzzle_states_pkey primary key (id),
    constraint public_puzzle_states_anonymous_user_id_fkey foreign key (anonymous_user_id) references anonymous_users (id) on delete cascade,
    constraint public_puzzle_states_user_id_fkey foreign key (user_id) references users (id) on delete cascade,
    constraint at_least_one_fk_not_null check (
        (
            (user_id is not null and anonymous_user_id is null)
            or (user_id is null and anonymous_user_id is not null)
        )
    ),
    constraint check_lifecycle check (
      jsonb_matches_schema (
        '{
            "type": "object",
            "properties": {
                "version": {
                "type": "number"
                },
                "events": {
                "type": "array",
                "items": {
                    "type": "object",
                    "properties": {
                    "type": {
                        "type": "string"
                    }
                    },
                    "required": ["type"],
                    "additionalProperties": true
                }
                }
            },
            "required": ["version", "events"],
            "additionalProperties": false
        }'::json,
        lifecycle
      )
    ),
    constraint check_game check (
      jsonb_matches_schema (
        '{
            "type": "object",
            "properties": {
                "version": {
                "type": "number"
                },
                "events": {
                "type": "array",
                "items": {
                    "type": "object",
                    "properties": {
                    "type": {
                        "type": "string"
                    }
                    },
                    "required": ["type"],
                    "additionalProperties": true
                }
                }
            },
            "required": ["version", "events"],
            "additionalProperties": false
        }'::json,
        game
      )
    )
);

create index if not exists puzzle_states_anonymous_user_id_idx on public.puzzle_states using btree (anonymous_user_id);

create index if not exists puzzle_states_user_id_idx on public.puzzle_states using btree (user_id);

create index if not exists puzzle_states_edition_idx on public.puzzle_states using btree (edition);

create unique index puzzle_states_edition_user_id_unique on public.puzzle_states using btree (edition, user_id)
where (user_id is not null);

create unique index puzzle_states_edition_anonymous_user_id_unique on public.puzzle_states using btree (edition, anonymous_user_id)
where (anonymous_user_id is not null);

create trigger on_public_puzzle_states_updated before
update on puzzle_states for each row
execute function moddatetime('updated_at');
