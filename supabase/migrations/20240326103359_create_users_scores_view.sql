CREATE OR REPLACE VIEW public.user_scores_view AS
WITH user_editions AS (
    SELECT DISTINCT edition
    FROM (
        SELECT edition FROM anagrama_scores
        UNION
        SELECT edition FROM quiz_scores
        UNION
        SELECT edition FROM wordoku_scores
        UNION
        SELECT edition FROM artmuddle_scores
        UNION
        SELECT edition FROM crossword_scores
        UNION
        SELECT edition FROM cryptex_scores
        UNION
        SELECT edition FROM quizmasterflash_scores
        UNION
        SELECT edition FROM whoami_scores
    ) AS all_editions
),
anagrama_counts AS (
    SELECT user_id, edition, COUNT(*) AS count
    FROM anagrama_scores
    GROUP BY user_id, edition
),
quiz_counts AS (
    SELECT user_id, edition, COUNT(*) AS count
    FROM quiz_scores
    GROUP BY user_id, edition
),
wordoku_counts AS (
    SELECT user_id, edition, COUNT(*) AS count
    FROM wordoku_scores
    GROUP BY user_id, edition
),
artmuddle_counts AS (
    SELECT user_id, edition, COUNT(*) AS count
    FROM artmuddle_scores
    GROUP BY user_id, edition
),
crossword_counts AS (
    SELECT user_id, edition, COUNT(*) AS count
    FROM crossword_scores
    GROUP BY user_id, edition
),
cryptex_counts AS (
    SELECT user_id, edition, COUNT(*) AS count
    FROM cryptex_scores
    GROUP BY user_id, edition
),
quizmasterflash_counts AS (
    SELECT user_id, edition, COUNT(*) AS count
    FROM quizmasterflash_scores
    GROUP BY user_id, edition
),
whoami_counts AS (
    SELECT user_id, edition, COUNT(*) AS count
    FROM whoami_scores
    GROUP BY user_id, edition
)
SELECT
    ue.edition,
    u.id AS user_id,
    COALESCE(an.count, 0) AS anagrama_scores,
    COALESCE(qz.count, 0) AS quiz_scores,
    COALESCE(wd.count, 0) AS wordoku_scores,
    COALESCE(am.count, 0) AS artmuddle_scores,
    COALESCE(cr.count, 0) AS crossword_scores,
    COALESCE(cx.count, 0) AS cryptex_scores,
    COALESCE(qm.count, 0) AS quizmasterflash_scores,
    COALESCE(wh.count, 0) AS whoami_scores
FROM
    user_editions ue
CROSS JOIN users u
LEFT JOIN anagrama_counts an ON ue.edition = an.edition AND u.id = an.user_id
LEFT JOIN quiz_counts qz ON ue.edition = qz.edition AND u.id = qz.user_id
LEFT JOIN wordoku_counts wd ON ue.edition = wd.edition AND u.id = wd.user_id
LEFT JOIN artmuddle_counts am ON ue.edition = am.edition AND u.id = am.user_id
LEFT JOIN crossword_counts cr ON ue.edition = cr.edition AND u.id = cr.user_id
LEFT JOIN cryptex_counts cx ON ue.edition = cx.edition AND u.id = cx.user_id
LEFT JOIN quizmasterflash_counts qm ON ue.edition = qm.edition AND u.id = qm.user_id
LEFT JOIN whoami_counts wh ON ue.edition = wh.edition AND u.id = wh.user_id
WHERE 
    COALESCE(an.count, 0) > 0
    OR COALESCE(qz.count, 0) > 0
    OR COALESCE(wd.count, 0) > 0
    OR COALESCE(am.count, 0) > 0
    OR COALESCE(cr.count, 0) > 0
    OR COALESCE(cx.count, 0) > 0
    OR COALESCE(qm.count, 0) > 0
    OR COALESCE(wh.count, 0) > 0;