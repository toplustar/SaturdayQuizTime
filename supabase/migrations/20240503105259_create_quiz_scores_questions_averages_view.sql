CREATE VIEW public.quiz_scores_questions_averages AS
SELECT
  edition,
  CONCAT('[', STRING_AGG(ROUND(avg_score::numeric, 2)::text, ', ' ORDER BY question), ']')::jsonb AS averages
FROM (
  SELECT
    qs.edition AS edition,
    q.question,
    AVG(q.score) AS avg_score
  FROM
    public.quiz_scores qs,
    LATERAL jsonb_array_elements_text(qs.questions) WITH ORDINALITY arr(q_text, idx),
    LATERAL (
      SELECT
        arr.q_text::integer AS score,
        arr.idx AS question
    ) AS q
  GROUP BY
    qs.edition, q.question
) AS subquery
GROUP BY
  edition;