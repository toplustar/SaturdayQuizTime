create view
  public.select_scores_averages as
select
  select_scores.handle,
  avg(select_scores.score) as average
from
  select_scores
where
  not select_scores.questions @> '[null]'::jsonb
group by
  select_scores.handle;

create view
  public.select_scores_questions_averages as
select
  subquery.handle,
  concat(
    '[',
    string_agg(
      round(subquery.avg_score, 2)::text,
      ', '::text
      order by
        subquery.question
    ),
    ']'
  )::jsonb as averages
from
  (
    select
      ss.handle,
      q.question,
      avg(q.score) as avg_score
    from
      select_scores ss,
      lateral jsonb_array_elements(ss.questions)
    with
      ordinality arr (q_element, idx),
      lateral (
        select
          coalesce(
            nullif(arr.q_element::text, 'null'::text)::numeric,
            0::numeric
          ) as score,
          arr.idx as question
      ) q
    where
      not ss.questions @> '[null]'::jsonb
    group by
      ss.handle,
      q.question
  ) subquery
group by
  subquery.handle;