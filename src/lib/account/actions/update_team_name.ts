import { z } from "astro/zod";
import { defineAction } from "astro:actions";
import { team_name_schema } from "~/lib/account/schemas";
import { UNAUTHORIZED_ACTION_ERROR, action_handler } from "~/lib/core/actions";
import { safe_service_call } from "~/lib/core/usecases/safe_service_call";

export const update_team_name = defineAction({
  accept: "json",
  input: z.object({
    team_name: team_name_schema,
  }),
  handler: action_handler(async ({ team_name }, { locals }) => {
    const { auth, supabase, mixpanel } = locals;
    if (auth.user.role !== "premium") {
      throw UNAUTHORIZED_ACTION_ERROR;
    }

    await safe_service_call(
      "supabase",
      supabase
        .from("premium_users")
        .update({ team_name })
        .eq("id", auth.user.id)
    );

    // TODO: extract
    mixpanel.client.people.set(auth.user.id, {
      "Team Name": team_name,
    });
  }),
});
