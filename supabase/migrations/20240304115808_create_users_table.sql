create table users (
    id uuid references auth.users not null primary key,
    team_name text not null,
    stripe_customer_id text not null
);

alter table users enable row level security;
create policy "Can view own user data." on users for select using (auth.uid() = id);
create policy "Can update own user data." on users for update using (auth.uid() = id);

create function public.handle_new_user()
returns trigger as $$
begin
    insert into public.users (id, team_name, stripe_customer_id)
    values
        (
            new.id,
            new.raw_user_meta_data ->> 'team_name',
            new.raw_user_meta_data ->> 'stripe_customer_id'
        );
    return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
    after insert on auth.users
    for each row execute procedure public.handle_new_user();