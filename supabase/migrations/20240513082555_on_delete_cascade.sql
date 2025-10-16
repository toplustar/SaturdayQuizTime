-- Auto generated using `pnpm supabase db diff`

alter table "public"."anagrama_scores" drop constraint "anagrama_scores_anonymous_user_id_fkey";

alter table "public"."anonymous_puzzle_reads" drop constraint "anonymous_puzzle_reads_anonymous_user_id_fkey";

alter table "public"."anonymous_quiz_reads" drop constraint "anonymous_quiz_reads_anonymous_user_id_fkey";

alter table "public"."artmuddle_scores" drop constraint "artmuddle_scores_anonymous_user_id_fkey";

alter table "public"."artmuddle_scores" drop constraint "artmuddle_scores_user_id_fkey";

alter table "public"."crossword_scores" drop constraint "crossword_scores_anonymous_user_id_fkey";

alter table "public"."crossword_scores" drop constraint "crossword_scores_user_id_fkey";

alter table "public"."cryptex_scores" drop constraint "cryptex_scores_anonymous_user_id_fkey";

alter table "public"."cryptex_scores" drop constraint "cryptex_scores_user_id_fkey";

alter table "public"."quiz_scores" drop constraint "quiz_scores_anonymous_user_id_fkey";

alter table "public"."quiz_scores" drop constraint "quiz_scores_user_id_fkey";

alter table "public"."quizmasterflash_scores" drop constraint "quizmasterflash_scores_anonymous_user_id_fkey";

alter table "public"."quizmasterflash_scores" drop constraint "quizmasterflash_scores_user_id_fkey";

alter table "public"."users" drop constraint "fk_users_auth_users";

alter table "public"."users" drop constraint "users_id_fkey";

alter table "public"."users_relationships" drop constraint "users_relationships_first_user_id_fkey";

alter table "public"."users_relationships" drop constraint "users_relationships_second_user_id_fkey";

alter table "public"."whoami_scores" drop constraint "whoami_scores_anonymous_user_id_fkey";

alter table "public"."whoami_scores" drop constraint "whoami_scores_user_id_fkey";

alter table "public"."wordoku_scores" drop constraint "wordoku_scores_anonymous_user_id_fkey";

alter table "public"."wordoku_scores" drop constraint "wordoku_scores_user_id_fkey";

alter table "public"."anagrama_scores" add constraint "public_anagrama_scores_anonymous_user_id_fkey" FOREIGN KEY (anonymous_user_id) REFERENCES anonymous_users(id) ON DELETE CASCADE not valid;

alter table "public"."anagrama_scores" validate constraint "public_anagrama_scores_anonymous_user_id_fkey";

alter table "public"."anonymous_puzzle_reads" add constraint "public_anonymous_puzzle_reads_anonymous_user_id_fkey" FOREIGN KEY (anonymous_user_id) REFERENCES anonymous_users(id) ON DELETE CASCADE not valid;

alter table "public"."anonymous_puzzle_reads" validate constraint "public_anonymous_puzzle_reads_anonymous_user_id_fkey";

alter table "public"."anonymous_quiz_reads" add constraint "public_anonymous_quiz_reads_anonymous_user_id_fkey" FOREIGN KEY (anonymous_user_id) REFERENCES anonymous_users(id) ON DELETE CASCADE not valid;

alter table "public"."anonymous_quiz_reads" validate constraint "public_anonymous_quiz_reads_anonymous_user_id_fkey";

alter table "public"."artmuddle_scores" add constraint "public_artmuddle_scores_anonymous_user_id_fkey" FOREIGN KEY (anonymous_user_id) REFERENCES anonymous_users(id) ON DELETE CASCADE not valid;

alter table "public"."artmuddle_scores" validate constraint "public_artmuddle_scores_anonymous_user_id_fkey";

alter table "public"."artmuddle_scores" add constraint "public_artmuddle_scores_user_id_fkey" FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE not valid;

alter table "public"."artmuddle_scores" validate constraint "public_artmuddle_scores_user_id_fkey";

alter table "public"."crossword_scores" add constraint "public_crossword_scores_anonymous_user_id_fkey" FOREIGN KEY (anonymous_user_id) REFERENCES anonymous_users(id) ON DELETE CASCADE not valid;

alter table "public"."crossword_scores" validate constraint "public_crossword_scores_anonymous_user_id_fkey";

alter table "public"."crossword_scores" add constraint "public_crossword_scores_user_id_fkey" FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE not valid;

alter table "public"."crossword_scores" validate constraint "public_crossword_scores_user_id_fkey";

alter table "public"."cryptex_scores" add constraint "public_cryptex_scores_anonymous_user_id_fkey" FOREIGN KEY (anonymous_user_id) REFERENCES anonymous_users(id) ON DELETE CASCADE not valid;

alter table "public"."cryptex_scores" validate constraint "public_cryptex_scores_anonymous_user_id_fkey";

alter table "public"."cryptex_scores" add constraint "public_cryptex_scores_user_id_fkey" FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE not valid;

alter table "public"."cryptex_scores" validate constraint "public_cryptex_scores_user_id_fkey";

alter table "public"."quiz_scores" add constraint "public_quiz_scores_anonymous_user_id_fkey" FOREIGN KEY (anonymous_user_id) REFERENCES anonymous_users(id) ON DELETE CASCADE not valid;

alter table "public"."quiz_scores" validate constraint "public_quiz_scores_anonymous_user_id_fkey";

alter table "public"."quiz_scores" add constraint "public_quiz_scores_user_id_fkey" FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE not valid;

alter table "public"."quiz_scores" validate constraint "public_quiz_scores_user_id_fkey";

alter table "public"."quizmasterflash_scores" add constraint "public_quizmasterflash_scores_anonymous_user_id_fkey" FOREIGN KEY (anonymous_user_id) REFERENCES anonymous_users(id) ON DELETE CASCADE not valid;

alter table "public"."quizmasterflash_scores" validate constraint "public_quizmasterflash_scores_anonymous_user_id_fkey";

alter table "public"."quizmasterflash_scores" add constraint "public_quizmasterflash_scores_user_id_fkey" FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE not valid;

alter table "public"."quizmasterflash_scores" validate constraint "public_quizmasterflash_scores_user_id_fkey";

alter table "public"."users" add constraint "public_users_id_fkey" FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE not valid;

alter table "public"."users" validate constraint "public_users_id_fkey";

alter table "public"."users_relationships" add constraint "public_users_relationships_first_user_id_fkey" FOREIGN KEY (first_user_id) REFERENCES users(id) ON DELETE CASCADE not valid;

alter table "public"."users_relationships" validate constraint "public_users_relationships_first_user_id_fkey";

alter table "public"."users_relationships" add constraint "public_users_relationships_second_user_id_fkey" FOREIGN KEY (second_user_id) REFERENCES users(id) ON DELETE CASCADE not valid;

alter table "public"."users_relationships" validate constraint "public_users_relationships_second_user_id_fkey";

alter table "public"."whoami_scores" add constraint "public_whoami_scores_anonymous_user_id_fkey" FOREIGN KEY (anonymous_user_id) REFERENCES anonymous_users(id) ON DELETE CASCADE not valid;

alter table "public"."whoami_scores" validate constraint "public_whoami_scores_anonymous_user_id_fkey";

alter table "public"."whoami_scores" add constraint "public_whoami_scores_user_id_fkey" FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE not valid;

alter table "public"."whoami_scores" validate constraint "public_whoami_scores_user_id_fkey";

alter table "public"."wordoku_scores" add constraint "public_wordoku_scores_anonymous_user_id_fkey" FOREIGN KEY (anonymous_user_id) REFERENCES anonymous_users(id) ON DELETE CASCADE not valid;

alter table "public"."wordoku_scores" validate constraint "public_wordoku_scores_anonymous_user_id_fkey";

alter table "public"."wordoku_scores" add constraint "public_wordoku_scores_user_id_fkey" FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE not valid;

alter table "public"."wordoku_scores" validate constraint "public_wordoku_scores_user_id_fkey";