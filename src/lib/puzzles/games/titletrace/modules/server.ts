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
import { titletrace_client_module } from "./client";
import light from "./icon.svg?raw";

export const titletrace_server_module = define_puzzle_server_module({
  client: titletrace_client_module,
  action: {
    handler: async (input, { supabase, user }) => {
      await safe_service_call(
        "supabase",
        supabase.from("titletrace_scores").insert({
          ...input,
          ...get_both_user_ids(user),
        })
      );
    },
    mixpanel: {
      event: events_data.complete_titletrace,
      people_increment: "Title Traces played",
    },
    slack_message: slack_messages.titletrace_completed,
  },
  statistics: {
    // @@VUE_TSC_IGNORE@@
    component: () => import("../components/stats.astro"),
    retrieve: async ({ user_id, editions }, { supabase }) => {
      const raw_scores = await safe_service_call(
        "supabase",
        supabase
          .from("titletrace_scores")
          .select("edition, clues_revealed")
          .eq("user_id", user_id)
          .in("edition", editions)
      );

      // Filter out null editions and ensure proper typing
      const scores = uniq_by(
        raw_scores.filter(
          (
            score
          ): score is { edition: string; clues_revealed: number | null } =>
            score.edition !== null
        ),
        "edition"
      );

      let total_clues_revealed = 0;
      let completed_attempts = 0;

      for (const { clues_revealed } of scores) {
        if (clues_revealed !== null) {
          total_clues_revealed += clues_revealed;
          completed_attempts++;
        }
      }

      const { current_streak, highest_streak } = calculate_streaks(
        scores,
        (score) => score.clues_revealed !== null // Include scores that were completed
      );

      return {
        played: scores.length,
        component_props: {
          current_streak,
          highest_streak,
          average_clues_to_answer_correctly: completed_attempts
            ? Math.round(total_clues_revealed / completed_attempts)
            : 0,
        },
      };
    },
  },
  completion: async ({ user_id, edition }, { supabase }) => {
    const scores = await safe_service_call(
      "supabase",
      supabase
        .from("titletrace_scores")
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
      supabase.from("titletrace_scores").select().eq("user_id", user_id)
    ),
  // @@VUE_TSC_IGNORE@@
  match_url: default_match_url(() => import("../components/titletrace.astro")),
  metadata: {
    title: "Title Trace",
    handle: "title-trace",
    icon: { light },
    description: "Guess the title of a Wikipedia article.",
    accent: "beige",
    section: "beta",
    help: () => import("./help.md"),
    disclaimer: {
      show: false,
      version: 0,
    },
  },
});
