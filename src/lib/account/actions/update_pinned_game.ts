import { z } from "astro/zod";
import { defineAction } from "astro:actions";
import { action_handler, UNAUTHORIZED_ACTION_ERROR } from "~/lib/core/actions";
import { safe_service_call } from "~/lib/core/usecases/safe_service_call";
import { puzzles_client_modules } from "~/lib/puzzles/modules/client";
import { QUIZ_DATA } from "~/lib/quiz/data";
import { SELECT_DATA } from "~/lib/select/data";

export const update_pinned_game = defineAction({
  accept: "form",
  input: z.object({
    type: z.enum(["add", "remove"]),
    name: z.enum([
      QUIZ_DATA.name,
      SELECT_DATA.name,
      ...puzzles_client_modules.map((mod) => mod.name),
    ]),
  }),
  handler: action_handler(async ({ type, name }, { locals }) => {
    const { auth, supabase } = locals;
    if (!(auth.user.role === "premium" || auth.user.role === "trial")) {
      throw UNAUTHORIZED_ACTION_ERROR;
    }

    const { pinned_games } = await safe_service_call(
      "supabase",
      supabase
        .from("users")
        .select("pinned_games")
        .eq("id", auth.user.id)
        .single()
    );

    if (type === "add") {
      if (pinned_games.includes(name)) {
        return;
      }
      pinned_games.push(name);
    } else {
      const index = pinned_games.indexOf(name);
      if (index === -1) {
        return;
      }
      pinned_games.splice(index, 1);
    }

    await safe_service_call(
      "supabase",
      supabase.from("users").update({ pinned_games }).eq("id", auth.user.id)
    );
  }),
});
