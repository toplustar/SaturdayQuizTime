CREATE OR REPLACE VIEW public.random_quiz_leadearboard_scores AS
SELECT
  qs.id,
  qs.edition,
  qs.score,
  pu.team_name
FROM quiz_scores AS qs
JOIN premium_users AS pu ON pu.id = qs.user_id
WHERE
  qs.user_id IS NOT NULL
  AND qs.submitted IS TRUE
  AND random() <= 0.1;

DROP FUNCTION IF EXISTS get_quiz_leaderboard_by_edition;
DROP TYPE IF EXISTS get_quiz_leaderboard_by_edition_entry;
DROP TYPE IF EXISTS get_quiz_leaderboard_by_edition_type;

CREATE OR REPLACE VIEW public.quiz_scores_averages AS
SELECT
  edition,
  AVG(score) as average
FROM quiz_scores
GROUP BY edition;

DROP FUNCTION IF EXISTS get_quiz_average_score_by_edition;