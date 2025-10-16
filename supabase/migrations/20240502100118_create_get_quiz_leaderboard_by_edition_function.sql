DROP FUNCTION IF EXISTS get_quiz_leaderboard_by_edition;
DROP TYPE IF EXISTS get_quiz_leaderboard_by_edition_entry;
DROP TYPE IF EXISTS get_quiz_leaderboard_by_edition_type;

CREATE TYPE get_quiz_leaderboard_by_edition_type AS ENUM ('best', 'random');

CREATE TYPE get_quiz_leaderboard_by_edition_entry AS (
    id UUID,
    score SMALLINT,
    team_name TEXT,
    type get_quiz_leaderboard_by_edition_type
);

CREATE OR REPLACE FUNCTION get_quiz_leaderboard_by_edition(edition_val TEXT)
RETURNS SETOF get_quiz_leaderboard_by_edition_entry AS
$$
DECLARE
    best_rows RECORD;
    random_rows RECORD;
    best_count INT := 0;
    random_count INT := 0;
BEGIN
    FOR best_rows IN (
        SELECT q.id, q.score, p.team_name
        FROM quiz_scores q
        INNER JOIN premium_users p ON q.user_id = p.id
        WHERE q.edition = edition_val
            AND q.score > 19
            AND q.submitted IS TRUE
            AND q.user_id IS NOT NULL
        ORDER BY RANDOM()
        LIMIT 8
    )
    LOOP
        RETURN NEXT ROW (best_rows.id, best_rows.score, best_rows.team_name, 'best'::get_quiz_leaderboard_by_edition_type);
        best_count := best_count + 1;
        EXIT WHEN best_count >= 8;
    END LOOP;

    FOR random_rows IN (
        SELECT q.id, q.score, p.team_name
        FROM quiz_scores q
        INNER JOIN premium_users p ON q.user_id = p.id
        WHERE q.edition = edition_val
            AND q.submitted IS TRUE
            AND q.user_id IS NOT NULL
            AND q.id NOT IN (SELECT id FROM quiz_scores WHERE score > 19)
        ORDER BY RANDOM()
        LIMIT 8
    )
    LOOP
        RETURN NEXT ROW (random_rows.id, random_rows.score, random_rows.team_name, 'random'::get_quiz_leaderboard_by_edition_type);
        random_count := random_count + 1;
        EXIT WHEN random_count >= 8;
    END LOOP;

    RETURN;
END;
$$
LANGUAGE PLPGSQL;
