-- Drop existing indexes
DROP INDEX IF EXISTS puzzle_states_edition_user_id_unique;
DROP INDEX IF EXISTS puzzle_states_edition_anonymous_user_id_unique;

-- Create updated indexes with additional column x
CREATE UNIQUE INDEX puzzle_states_edition_user_id_unique
ON public.puzzle_states USING btree (edition, puzzle_id, user_id)
WHERE (user_id IS NOT NULL);

CREATE UNIQUE INDEX puzzle_states_edition_anonymous_user_id_unique
ON public.puzzle_states USING btree (edition, puzzle_id, anonymous_user_id)
WHERE (anonymous_user_id IS NOT NULL);
