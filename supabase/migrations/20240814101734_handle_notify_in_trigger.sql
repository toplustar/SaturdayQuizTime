create or replace function public.handle_new_user()
returns trigger as $$
begin
    insert into public.users (id, supertokens_id, notify)
    values
        (
            new.id,
            new.raw_user_meta_data ->> 'supertokens_id',
            case
                when new.phone is not null
                then 'phone'::public.public_users_notify_type
                else 'email'::public.public_users_notify_type
            end
        );
    return new;
end;
$$ language plpgsql security definer;