-- Step 1: Add column guesses (jsonb type)
ALTER TABLE public.outoforder_scores
ADD COLUMN guesses jsonb;

-- Step 2: Add a constraint to enforce `guesses` as an array of arrays of booleans
ALTER TABLE public.outoforder_scores
ADD CONSTRAINT check_guesses CHECK (
  jsonb_matches_schema(
    '{
        "type": "array",
        "items": {
            "type": "array",
            "items": {
                "type": "boolean"
            }
        }
    }'::json,
    guesses
  )
);

-- Step 3: Add column solved with default false
ALTER TABLE public.outoforder_scores
ADD COLUMN solved boolean;

-- Step 4: Update all records to duplicate `score` into `guesses`
-- Assuming `score` is an array of booleans, convert it to an array of arrays of booleans
UPDATE public.outoforder_scores
SET guesses = jsonb_build_array(score);

-- Step 5: Update all records to set `solved` based on some condition
-- Assuming `solved` should be true if every boolean in `score` is true
UPDATE public.outoforder_scores
SET solved = (
  SELECT bool_and(value::boolean)
  FROM jsonb_array_elements(score)
);

-- Step 6: Remove the default value for `solved`
ALTER TABLE public.outoforder_scores
ALTER COLUMN solved SET NOT NULL;

-- Step 7: Remove the `score` column
ALTER TABLE public.outoforder_scores
DROP COLUMN score;
