create table
  public.outoforder_scores (
    id uuid not null default uuid_generate_v4 (),
    edition text not null,
    user_id uuid null,
    anonymous_user_id uuid null,
    seconds smallint not null,
    score jsonb not null,
    created_at timestamp with time zone null default current_timestamp,
    updated_at timestamp with time zone null default current_timestamp,
    constraint outoforder_scores_pkey primary key (id),
    constraint public_outoforder_scores_anonymous_user_id_fkey foreign key (anonymous_user_id) references anonymous_users (id) on delete cascade,
    constraint public_outoforder_scores_user_id_fkey foreign key (user_id) references users (id) on delete cascade,
    constraint outoforder_scores_seconds_check check ((seconds > 0)),
    constraint at_least_one_fk_not_null check (
      (
        (
          (user_id is not null)
          and (anonymous_user_id is null)
        )
        or (
          (user_id is null)
          and (anonymous_user_id is not null)
        )
      )
    ),
    constraint check_score check (
      jsonb_matches_schema (
        '{
            "type": "array",
            "items": {
                "type": "boolean"
            }
        }
        '::json,
        score
      )
    )
  );

create index if not exists outoforder_scores_anonymous_user_id_idx on public.outoforder_scores using btree (anonymous_user_id);

create index if not exists outoforder_scores_user_id_idx on public.outoforder_scores using btree (user_id);

create trigger on_public_outoforder_scores_updated before
update on outoforder_scores for each row
execute function moddatetime ('updated_at');

drop view if exists public.users_scores;

create view
  public.users_scores as
with
  user_editions as (
    select distinct
      all_editions.edition
    from
      (
        select
          anagrama_scores.edition
        from
          anagrama_scores
        union
        select
          quiz_scores.edition
        from
          quiz_scores
        union
        select
          wordoku_scores.edition
        from
          wordoku_scores
        union
        select
          artmuddle_scores.edition
        from
          artmuddle_scores
        union
        select
          crossword_scores.edition
        from
          crossword_scores
        union
        select
          cryptex_scores.edition
        from
          cryptex_scores
        union
        select
          quizmasterflash_scores.edition
        from
          quizmasterflash_scores
        union
        select
          whoami_scores.edition
        from
          whoami_scores
        union
        select
          cryptic_crossword_scores.edition
        from
          cryptic_crossword_scores
        union
        select
          outoforder_scores.edition
        from
          outoforder_scores
      ) all_editions
  ),
  anagrama_counts as (
    select
      anagrama_scores.user_id,
      anagrama_scores.edition,
      count(*) as count
    from
      anagrama_scores
    group by
      anagrama_scores.user_id,
      anagrama_scores.edition
  ),
  quiz_counts as (
    select
      quiz_scores.user_id,
      quiz_scores.edition,
      count(*) as count
    from
      quiz_scores
    group by
      quiz_scores.user_id,
      quiz_scores.edition
  ),
  wordoku_counts as (
    select
      wordoku_scores.user_id,
      wordoku_scores.edition,
      count(*) as count
    from
      wordoku_scores
    group by
      wordoku_scores.user_id,
      wordoku_scores.edition
  ),
  artmuddle_counts as (
    select
      artmuddle_scores.user_id,
      artmuddle_scores.edition,
      count(*) as count
    from
      artmuddle_scores
    group by
      artmuddle_scores.user_id,
      artmuddle_scores.edition
  ),
  crossword_counts as (
    select
      crossword_scores.user_id,
      crossword_scores.edition,
      count(*) as count
    from
      crossword_scores
    group by
      crossword_scores.user_id,
      crossword_scores.edition
  ),
  cryptex_counts as (
    select
      cryptex_scores.user_id,
      cryptex_scores.edition,
      count(*) as count
    from
      cryptex_scores
    group by
      cryptex_scores.user_id,
      cryptex_scores.edition
  ),
  quizmasterflash_counts as (
    select
      quizmasterflash_scores.user_id,
      quizmasterflash_scores.edition,
      count(*) as count
    from
      quizmasterflash_scores
    group by
      quizmasterflash_scores.user_id,
      quizmasterflash_scores.edition
  ),
  whoami_counts as (
    select
      whoami_scores.user_id,
      whoami_scores.edition,
      count(*) as count
    from
      whoami_scores
    group by
      whoami_scores.user_id,
      whoami_scores.edition
  ),
  cryptic_crossword_counts as (
    select
      cryptic_crossword_scores.user_id,
      cryptic_crossword_scores.edition,
      count(*) as count
    from
      cryptic_crossword_scores
    group by
      cryptic_crossword_scores.user_id,
      cryptic_crossword_scores.edition
  ),
  outoforder_counts as (
    select
      outoforder_scores.user_id,
      outoforder_scores.edition,
      count(*) as count
    from
      outoforder_scores
    group by
      outoforder_scores.user_id,
      outoforder_scores.edition
  )
select
  ue.edition,
  u.id as user_id,
  coalesce(an.count, 0::bigint) as anagrama_scores,
  coalesce(qz.count, 0::bigint) as quiz_scores,
  coalesce(wd.count, 0::bigint) as wordoku_scores,
  coalesce(am.count, 0::bigint) as artmuddle_scores,
  coalesce(cr.count, 0::bigint) as crossword_scores,
  coalesce(cx.count, 0::bigint) as cryptex_scores,
  coalesce(qm.count, 0::bigint) as quizmasterflash_scores,
  coalesce(wh.count, 0::bigint) as whoami_scores,
  coalesce(cc.count, 0::bigint) as cryptic_crossword_scores,
  coalesce(ooo.count, 0::bigint) as outoforder_scores
from
  user_editions ue
  cross join users u
  left join anagrama_counts an on ue.edition = an.edition
  and u.id = an.user_id
  left join quiz_counts qz on ue.edition = qz.edition
  and u.id = qz.user_id
  left join wordoku_counts wd on ue.edition = wd.edition
  and u.id = wd.user_id
  left join artmuddle_counts am on ue.edition = am.edition
  and u.id = am.user_id
  left join crossword_counts cr on ue.edition = cr.edition
  and u.id = cr.user_id
  left join cryptex_counts cx on ue.edition = cx.edition
  and u.id = cx.user_id
  left join quizmasterflash_counts qm on ue.edition = qm.edition
  and u.id = qm.user_id
  left join whoami_counts wh on ue.edition = wh.edition
  and u.id = wh.user_id
  left join cryptic_crossword_counts cc on ue.edition = cc.edition
  and u.id = cc.user_id
  left join outoforder_counts ooo on ue.edition = ooo.edition
  and u.id = ooo.user_id
where
  coalesce(an.count, 0::bigint) > 0
  or coalesce(qz.count, 0::bigint) > 0
  or coalesce(wd.count, 0::bigint) > 0
  or coalesce(am.count, 0::bigint) > 0
  or coalesce(cr.count, 0::bigint) > 0
  or coalesce(cx.count, 0::bigint) > 0
  or coalesce(qm.count, 0::bigint) > 0
  or coalesce(wh.count, 0::bigint) > 0
  or coalesce(cc.count, 0::bigint) > 0
  or coalesce(ooo.count, 0::bigint) > 0;