ALTER TABLE public.outoforder_scores 
DROP CONSTRAINT outoforder_scores_seconds_check;

ALTER TABLE public.outoforder_scores 
DROP COLUMN seconds;