ALTER TABLE public.users
ADD COLUMN weekly_sms_sent smallint DEFAULT 0 NOT NULL;

ALTER TABLE public.users
ADD CONSTRAINT weekly_sms_sent_check CHECK (weekly_sms_sent BETWEEN 0 AND 5);

ALTER TABLE public.users
ADD COLUMN upgrade_sms_sent TIMESTAMP NULL;

ALTER TABLE public.users
ADD COLUMN deletion_sms_sent TIMESTAMP NULL;

CREATE OR REPLACE FUNCTION increase_weekly_sms() RETURNS VOID AS $$
BEGIN
    UPDATE users
    SET weekly_sms_sent = weekly_sms_sent + 1
    WHERE id IN (
        SELECT u.id
        FROM auth_users au
        JOIN users u ON au.id = u.id
        LEFT JOIN premium_users pu ON u.id = pu.id
        WHERE 
            au.phone IS NOT NULL 
            AND (pu.id IS NULL OR pu.active = false)
            AND u.weekly_sms_sent < 5
    );
END;
$$ LANGUAGE plpgsql;
