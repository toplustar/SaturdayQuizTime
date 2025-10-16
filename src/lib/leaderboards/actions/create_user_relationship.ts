import { z } from "astro/zod";
import { defineAction } from "astro:actions";
import {
  action_handler,
  create_action_error,
  UNAUTHORIZED_ACTION_ERROR,
} from "~/lib/core/actions";
import { errors_data, ProjectError } from "~/lib/core/errors";
import { safe_service_call } from "~/lib/core/usecases/safe_service_call";
import { events_data } from "~/lib/tracking/mixpanel_events";

export const create_user_relationship = defineAction({
  accept: "json",
  input: z.object({
    user_id: z.string(),
  }),
  handler: action_handler(async ({ user_id: user_2 }, { locals }) => {
    const { auth, supabase, mixpanel } = locals;
    if (auth.user.role !== "premium") {
      throw UNAUTHORIZED_ACTION_ERROR;
    }

    const user_1 = auth.user.id;

    // .or doesn't work unfortunately
    const [relationship1, relationship2] = await Promise.all([
      safe_service_call(
        "supabase",
        supabase
          .from("users_relationships")
          .select()
          .eq("first_user_id", user_1)
          .eq("second_user_id", user_2)
          .maybeSingle()
      ),
      safe_service_call(
        "supabase",
        supabase
          .from("users_relationships")
          .select()
          .eq("first_user_id", user_2)
          .eq("second_user_id", user_1)
          .maybeSingle()
      ),
    ]);

    if (relationship1 || relationship2) {
      throw create_action_error(
        new ProjectError(errors_data.leaderboard_existing_relationship()),
        {
          code: "BAD_REQUEST",
        }
      );
    }

    await safe_service_call(
      "supabase",
      supabase.from("users_relationships").insert({
        first_user_id: user_1,
        second_user_id: user_2,
      })
    );

    mixpanel.track(events_data.create_user_relationship());
  }),
});
