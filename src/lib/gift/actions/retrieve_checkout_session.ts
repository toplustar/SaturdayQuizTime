import { link } from "astro-typed-links/link";
import { z } from "astro/zod";
import { defineAction } from "astro:actions";
import { action_handler } from "~/lib/core/actions";
import { errors_data, ProjectError } from "~/lib/core/errors";

export const retrieve_checkout_session = defineAction({
  accept: "json",
  input: z.object({
    session_id: z.string(),
  }),
  handler: action_handler(async ({ session_id }, { locals, url }) => {
    const { supabase } = locals;

    const { data, error } = await supabase
      .from("promotion_codes")
      .select("code")
      .eq("session_id", session_id)
      .is("used_at", null)
      .single();

    if (error) {
      throw new ProjectError(
        errors_data.internal_error({ service: "supabase" }),
        {
          cause: `No promotion code found for session_id ${session_id}.`,
        }
      );
    }

    return {
      promotion_code: data.code,
      url:
        url.origin +
        link("/gift/redeem/", {
          searchParams: {
            code: data.code,
          },
        }),
    };
  }),
});
