drop view if exists public.quiz_scores_averages;

create view
  public.quiz_scores_averages as
select
  quiz_scores.edition,
  avg(quiz_scores.score) as average
from
  quiz_scores
where
  not quiz_scores.questions @> '[null]'::jsonb
group by
  quiz_scores.edition;

drop view if exists public.quiz_scores_questions_averages;

create view
  public.quiz_scores_questions_averages as
select
  subquery.edition,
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
      qs.edition,
      q.question,
      avg(q.score) as avg_score
    from
      quiz_scores qs,
      lateral jsonb_array_elements(qs.questions)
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
      not qs.questions @> '[null]'::jsonb
    group by
      qs.edition,
      q.question
  ) subquery
group by
  subquery.edition;