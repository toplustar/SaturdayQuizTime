alter table public.cryptex_scores drop column hints_taken;
alter table public.cryptex_scores add column hints_used smallint not null check (hints_used >= 0);