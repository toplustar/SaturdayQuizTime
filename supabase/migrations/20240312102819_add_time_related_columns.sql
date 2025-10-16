create extension if not exists moddatetime schema extensions;

alter table anagrama_scores
add column created_at timestamp with time zone default current_timestamp,
add column updated_at timestamp with time zone default current_timestamp;

create trigger on_public_anagrama_scores_updated
before update on anagrama_scores
for each row execute procedure moddatetime(updated_at);

alter table anonymous_puzzle_reads
add column created_at timestamp with time zone default current_timestamp,
add column updated_at timestamp with time zone default current_timestamp;

create trigger on_public_anonymous_puzzle_reads_updated
before update on anonymous_puzzle_reads
for each row execute procedure moddatetime(updated_at);

alter table anonymous_quiz_reads
add column created_at timestamp with time zone default current_timestamp,
add column updated_at timestamp with time zone default current_timestamp;

create trigger on_public_anonymous_quiz_reads_updated
before update on anonymous_quiz_reads
for each row execute procedure moddatetime(updated_at);

alter table anonymous_users
add column created_at timestamp with time zone default current_timestamp,
add column updated_at timestamp with time zone default current_timestamp;

create trigger on_public_anonymous_users_updated
before update on anonymous_users
for each row execute procedure moddatetime(updated_at);

alter table artmuddle_scores
add column created_at timestamp with time zone default current_timestamp,
add column updated_at timestamp with time zone default current_timestamp;

create trigger on_public_artmuddle_scores_updated
before update on artmuddle_scores
for each row execute procedure moddatetime(updated_at);

alter table crossword_scores
add column created_at timestamp with time zone default current_timestamp,
add column updated_at timestamp with time zone default current_timestamp;

create trigger on_public_crossword_scores_updated
before update on crossword_scores
for each row execute procedure moddatetime(updated_at);

alter table cryptex_scores
add column created_at timestamp with time zone default current_timestamp,
add column updated_at timestamp with time zone default current_timestamp;

create trigger on_public_cryptex_scores_updated
before update on cryptex_scores
for each row execute procedure moddatetime(updated_at);

alter table premium_users
add column created_at timestamp with time zone default current_timestamp,
add column updated_at timestamp with time zone default current_timestamp;

create trigger on_public_premium_users_updated
before update on premium_users
for each row execute procedure moddatetime(updated_at);

alter table quiz_scores
add column created_at timestamp with time zone default current_timestamp,
add column updated_at timestamp with time zone default current_timestamp;

create trigger on_public_quiz_scores_updated
before update on quiz_scores
for each row execute procedure moddatetime(updated_at);

alter table quizmasterflash_scores
add column created_at timestamp with time zone default current_timestamp,
add column updated_at timestamp with time zone default current_timestamp;

create trigger on_public_quizmasterflash_scores_updated
before update on quizmasterflash_scores
for each row execute procedure moddatetime(updated_at);

alter table users
add column created_at timestamp with time zone default current_timestamp,
add column updated_at timestamp with time zone default current_timestamp;

create trigger on_public_users_updated
before update on users
for each row execute procedure moddatetime(updated_at);

alter table users_relationships
add column created_at timestamp with time zone default current_timestamp,
add column updated_at timestamp with time zone default current_timestamp;

create trigger on_public_users_relationships_updated
before update on users_relationships
for each row execute procedure moddatetime(updated_at);

alter table whoami_scores
add column created_at timestamp with time zone default current_timestamp,
add column updated_at timestamp with time zone default current_timestamp;

create trigger on_public_whoami_scores_updated
before update on whoami_scores
for each row execute procedure moddatetime(updated_at);

alter table wordoku_scores
add column created_at timestamp with time zone default current_timestamp,
add column updated_at timestamp with time zone default current_timestamp;

create trigger on_public_wordoku_scores_updated
before update on wordoku_scores
for each row execute procedure moddatetime(updated_at);
