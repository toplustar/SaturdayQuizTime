import { z } from "astro/zod";
import { defineAction } from "astro:actions";
import { UNAUTHORIZED_ACTION_ERROR, action_handler } from "~/lib/core/actions";
import { delete_relationship } from "~/lib/leaderboards/usecases/delete_relationship";

export const delete_user_relationship = defineAction({
  accept: "json",
  input: z.object({
    user_id: z.string(),
  }),
  handler: action_handler(async ({ user_id }, { locals }) => {
    const { auth } = locals;
    if (auth.user.role !== "premium") {
      throw UNAUTHORIZED_ACTION_ERROR;
    }
    await delete_relationship(locals, auth.user.id, user_id);
  }),
});
