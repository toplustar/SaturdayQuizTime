import { get_both_user_ids } from "~/lib/auth/usecases/get_both_user_ids";
import { slack_messages } from "~/lib/communications/slack_messages";
import { uniq_by } from "~/lib/core/lodash";
import { safe_service_call } from "~/lib/core/usecases/safe_service_call";
import { calculate_streaks } from "~/lib/statistics/utils/calculate_streaks";
import { events_data } from "~/lib/tracking/mixpanel_events";
import {
  default_match_url,
  define_puzzle_server_module,
} from "../../../modules/helpers";
import { quizmasterflash_client_module } from "./client";
import light from "./icon.svg?raw";

export const quizmasterflash_server_module = define_puzzle_server_module({
  client: quizmasterflash_client_module,
  action: {
    handler: async (input, { supabase, user }) => {
      await safe_service_call(
        "supabase",
        supabase.from("quizmasterflash_scores").insert({
          ...input,
          ...get_both_user_ids(user),
        })
      );
    },
    mixpanel: {
      event: events_data.complete_quizmasterflash,
      people_increment: "Quizmaster Flashes played",
    },
    slack_message: slack_messages.quizmasterflash_completed,
  },
  statistics: {
    // @@VUE_TSC_IGNORE@@
    component: () => import("../components/stats.astro"),
    retrieve: async ({ user_id, editions }, { supabase }) => {
      const scores = uniq_by(
        await safe_service_call(
          "supabase",
          supabase
            .from("quizmasterflash_scores")
            .select("edition, solved, guesses, distance")
            .eq("user_id", user_id)
            .in("edition", editions)
        ),
        "edition"
      );

      let total_solved = 0;
      let perfect_scores = 0;

      for (const { solved, distance } of scores) {
        if (solved) {
          total_solved++;
        }
        if (distance === 0) {
          perfect_scores++;
        }
      }

      const { current_streak, highest_streak } = calculate_streaks(
        scores,
        (score) => score.solved
      );

      return {
        played: scores.length,
        component_props: {
          average_solved: total_solved / scores.length,
          perfect_scores,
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
        .from("quizmasterflash_scores")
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
      supabase.from("quizmasterflash_scores").select().eq("user_id", user_id)
    ),
  match_url: default_match_url(
    // @@VUE_TSC_IGNORE@@
    () => import("../components/quizmasterflash.astro")
  ),
  metadata: {
    title: "Quizmaster Flash",
    handle: "quizmaster-flash",
    icon: { light },
    description: "Put your geography knowledge to the test.",
    accent: "blue",
    section: "popular",
    help: () => import("./help.md"),
    disclaimer: {
      show: false,
      version: 0,
    },
  },
});
