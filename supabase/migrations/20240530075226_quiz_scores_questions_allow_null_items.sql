ALTER TABLE public.quiz_scores
DROP CONSTRAINT IF EXISTS check_questions;

ALTER TABLE public.quiz_scores
ADD CONSTRAINT check_questions CHECK (
    extensions.jsonb_matches_schema (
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
);

CREATE OR REPLACE VIEW public.quiz_scores_questions_averages AS
SELECT
  subquery.edition,
  concat(
    '[',
    string_agg(
      round(subquery.avg_score, 2)::text,
      ', '::text
      ORDER BY
        subquery.question
    ),
    ']'
  )::jsonb AS averages
FROM
  (
    SELECT
      qs.edition,
      q.question,
      AVG(q.score) AS avg_score
    FROM
      quiz_scores qs,
      LATERAL jsonb_array_elements(qs.questions) WITH ORDINALITY arr (q_element, idx),
      LATERAL (
        SELECT
          COALESCE(NULLIF(arr.q_element::text, 'null')::numeric, 0) AS score,
          arr.idx AS question
      ) q
    GROUP BY
      qs.edition,
      q.question
  ) subquery
GROUP BY
  subquery.edition;
