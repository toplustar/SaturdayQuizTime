alter table "public"."moviematrix_scores" add column "movies_found" smallint;

alter table "public"."moviematrix_scores" add constraint "moviematrix_scores_movies_found_check" CHECK (((movies_found >= 0) AND (movies_found <= 4))) not valid;

alter table "public"."moviematrix_scores" validate constraint "moviematrix_scores_movies_found_check";


