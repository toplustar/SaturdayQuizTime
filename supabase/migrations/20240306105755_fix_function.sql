set check_function_bodies = off;

create or replace function public.handle_new_user()
returns trigger as $$
begin
    insert into public.users (id, supertokens_id)
    values
        (
            new.id,
            new.raw_user_meta_data ->> 'supertokens_id'
        );
    return new;
end;
$$ language plpgsql security definer;