alter table "public"."users" drop column "stripe_customer_id";
alter table "public"."users" drop column "team_name";
alter table "public"."users" add column "supertokens_id" text not null;

create unique index users_supertokens_id_key on public.users using btree (supertokens_id);
alter table "public"."users" add constraint "users_supertokens_id_key" unique using index "users_supertokens_id_key";

set check_function_bodies = off;

create or replace function public.handle_new_user()
returns trigger as $$
begin
    insert into public.users (id, supertokens_id)
    values
        (
            new.id,
            new.supertokens_id ->> 'supertokens_id'
        );
    return new;
end;
$$ language plpgsql security definer;