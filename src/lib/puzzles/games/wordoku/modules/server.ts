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
import { wordoku_client_module } from "./client";
import light from "./icon.svg?raw";

export const wordoku_server_module = define_puzzle_server_module({
  client: wordoku_client_module,
  action: {
    handler: async (input, { supabase, user }) => {
      await safe_service_call(
        "supabase",
        supabase.from("wordoku_scores").insert({
          ...input,
          ...get_both_user_ids(user),
        })
      );
    },
    mixpanel: {
      event: events_data.complete_wordoku,
      people_increment: "Wordokus played",
    },
    slack_message: slack_messages.wordoku_completed,
  },
  statistics: {
    // @@VUE_TSC_IGNORE@@
    component: () => import("../components/stats.astro"),
    retrieve: async ({ user_id, editions }, { supabase }) => {
      const scores = uniq_by(
        await safe_service_call(
          "supabase",
          supabase
            .from("wordoku_scores")
            .select("edition, seconds, moves, hints_used")
            .eq("user_id", user_id)
            .in("edition", editions)
        ),
        "edition"
      );

      let total_time = 0;
      let total_moves = 0;
      let fastest_time = Infinity;

      for (const { seconds, moves } of scores) {
        total_time += seconds;
        total_moves += moves;
        if (seconds < fastest_time) {
          fastest_time = seconds;
        }
      }

      const { current_streak, highest_streak } = calculate_streaks(
        scores,
        (score) => score.hints_used === 0
      );

      return {
        played: scores.length,
        component_props: {
          average_time: total_time / scores.length,
          average_moves: total_moves / scores.length,
          fastest_time,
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
        .from("wordoku_scores")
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
      supabase.from("wordoku_scores").select().eq("user_id", user_id)
    ),
  // @@VUE_TSC_IGNORE@@
  match_url: default_match_url(() => import("../components/wordoku.astro")),
  metadata: {
    title: "Wordoku",
    handle: "wordoku",
    icon: { light },
    description: "Find the only possible words that fill the grid.",
    accent: "green",
    section: "normal",
    help: () => import("./help.md"),
    disclaimer: {
      show: true,
      version: 0,
      content: () => import("./disclaimer.md"),
    },
  },
});
