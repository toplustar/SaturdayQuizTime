CREATE VIEW public.quiz_scores_with_team_name AS
SELECT qs.edition, qs.user_id, qs.score, pu.team_name
FROM public.quiz_scores qs
LEFT JOIN public.premium_users pu ON qs.user_id = pu.id
WHERE qs.user_id IS NOT NULL AND pu.team_name IS NOT NULL;