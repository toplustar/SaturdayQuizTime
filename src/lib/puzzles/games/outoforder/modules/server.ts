import { get_both_user_ids } from "~/lib/auth/usecases/get_both_user_ids";
import { slack_messages } from "~/lib/communications/slack_messages";
import { uniq_by } from "~/lib/core/lodash";
import { safe_service_call } from "~/lib/core/usecases/safe_service_call";
import {
  default_match_url,
  define_puzzle_server_module,
} from "~/lib/puzzles/modules/helpers";
import { calculate_streaks } from "~/lib/statistics/utils/calculate_streaks";
import { events_data } from "~/lib/tracking/mixpanel_events";
import { outoforder_client_module } from "./client";
import light from "./icon.svg?raw";

const compute_solved = (guesses: Array<Array<boolean>>) =>
  guesses.at(-1)!.every((e) => e);

export const outoforder_server_module = define_puzzle_server_module({
  client: outoforder_client_module,
  action: {
    handler: async (input, { supabase, user }) => {
      await safe_service_call(
        "supabase",
        supabase.from("outoforder_scores").insert({
          solved: compute_solved(input.guesses),
          ...input,
          ...get_both_user_ids(user),
        })
      );
    },
    mixpanel: {
      event: (input) =>
        events_data.complete_outoforder({
          solved: compute_solved(input.guesses),
          ...input,
        }),
      people_increment: "Out of Order played",
    },
    slack_message: (input) =>
      slack_messages.outoforder_completed({
        solved: compute_solved(input.guesses),
        ...input,
      }),
  },
  statistics: {
    // @@VUE_TSC_IGNORE@@
    component: () => import("../components/stats.astro"),
    retrieve: async ({ user_id, editions }, { supabase }) => {
      const scores = uniq_by(
        await safe_service_call(
          "supabase",
          supabase
            .from("outoforder_scores")
            .select("edition, solved")
            .eq("user_id", user_id)
            .in("edition", editions)
        ),
        "edition"
      );

      const { current_streak, highest_streak } = calculate_streaks(
        scores,
        (score) => score.solved
      );

      return {
        played: scores.length,
        component_props: {
          current_streak,
          highest_streak,
        },
      };
    },
  },
  completion: async ({ user_id, edition }, { supabase }) => {
    const scores = await safe_service_call(
      "supabase",
      supabase
        .from("outoforder_scores")
        .select("id")
        .eq("user_id", user_id)
        .eq("edition", edition)
        .limit(1)
    );

    return scores.length > 0;
  },
  scores: ({ user_id }, { supabase }) =>
    safe_service_call(
      "supabase",
      supabase.from("outoforder_scores").select().eq("user_id", user_id)
    ),
  // @@VUE_TSC_IGNORE@@
  match_url: default_match_url(() => import("../components/outoforder.astro")),
  metadata: {
    title: "Out of Order",
    handle: "out-of-order",
    icon: { light },
    description: "A sorting game for list lovers.",
    accent: "pink",
    section: "popular",
    help: () => import("./help.md"),
    disclaimer: {
      show: false,
      version: 0,
    },
  },
});
