-- Ensure uniqueness on edition + user_id where user_id is not null
CREATE UNIQUE INDEX quiz_scores_edition_user_id_unique
ON public.quiz_scores (edition, user_id)
WHERE user_id IS NOT NULL;

-- Ensure uniqueness on edition + anonymous_user_id where anonymous_user_id is not null
CREATE UNIQUE INDEX quiz_scores_edition_anonymous_user_id_unique
ON public.quiz_scores (edition, anonymous_user_id)
WHERE anonymous_user_id IS NOT NULL;
