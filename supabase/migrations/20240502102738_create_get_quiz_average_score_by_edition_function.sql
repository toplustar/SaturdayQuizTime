CREATE OR REPLACE FUNCTION get_quiz_average_score_by_edition(edition_val text)
RETURNS numeric AS $$
DECLARE
    average_score numeric;
BEGIN
    SELECT AVG(score)::numeric INTO average_score
    FROM public.quiz_scores
    WHERE edition = edition_val;

    RETURN COALESCE(average_score, 0);
END;
$$ LANGUAGE plpgsql;