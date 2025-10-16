UPDATE users
SET weekly_sms_sent = 5
WHERE id IN (
    SELECT u.id
    FROM auth_users au
    JOIN users u ON au.id = u.id
    LEFT JOIN premium_users pu ON u.id = pu.id
    WHERE 
        au.phone IS NOT NULL 
        AND (pu.id IS NULL OR pu.active = false)
        AND u.weekly_sms_sent = 0
        AND u.created_at <= NOW() - INTERVAL '5 weeks'
);
