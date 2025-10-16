ALTER TABLE public.quiz_scores ADD column questions jsonb;

CREATE extension pg_jsonschema WITH SCHEMA extensions;

ALTER TABLE public.quiz_scores
ADD CONSTRAINT check_questions CHECK (
    extensions.jsonb_matches_schema(
        '{
            "type": "array",
            "items": {
                "type": "number"
            }
        }'::json,
        questions
    )
);

UPDATE public.quiz_scores
SET questions = ('[' || score_key || ']')::jsonb;

ALTER TABLE public.quiz_scores
ALTER column questions SET NOT NULL;

ALTER TABLE public.quiz_scores
DROP column score_key;