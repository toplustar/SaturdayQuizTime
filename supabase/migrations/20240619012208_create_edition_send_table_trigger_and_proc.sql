CREATE TABLE "public"."edition_sends" (
    "id" uuid NOT NULL primary key default uuid_generate_v4(),
    "edition" text,
    "submitted_at" timestamp with time zone NOT NULL default current_timestamp,
    "submitted_by" text,
    "scheduled_for" timestamp with time zone,
    "input_validated_at" timestamp with time zone,
    "time_validated_at" timestamp with time zone,
    "edition_validated_at" timestamp with time zone,
    "chunks_created" integer NOT NULL DEFAULT 0,
    "chunks_completed" integer NOT NULL DEFAULT 0,
    "completed_at" timestamp with time zone,
    "log" jsonb NOT NULL DEFAULT '[]'::jsonb,
    "error_message" text,
    "is_premium" boolean,
    "is_test" boolean,
    "updated_at" timestamp with time zone
);

SET check_function_bodies = OFF;

-- Function to append a string element to the array in the `log` column
-- in public.edition_sends for a specified ID
CREATE OR REPLACE FUNCTION public.append_to_log_in_row(row_id uuid, message text)
RETURNS void
LANGUAGE plpgsql
AS $function$
BEGIN
  UPDATE edition_sends
  SET log = log || jsonb_build_array(message)
  WHERE id = row_id;
END;
$function$;

GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON "public"."edition_sends" TO "service_role";

REVOKE ALL ON "public"."edition_sends" FROM "anon", "authenticated";

CREATE TRIGGER handle_updated_at 
BEFORE UPDATE ON public.edition_sends 
FOR EACH ROW 
EXECUTE FUNCTION moddatetime('updated_at');
