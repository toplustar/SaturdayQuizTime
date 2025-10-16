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
import { fragments_client_module } from "./client";
import light from "./icon.svg?raw";

export const fragments_server_module = define_puzzle_server_module({
  client: fragments_client_module,
  action: {
    handler: async (input, { supabase, user }) => {
      await safe_service_call(
        "supabase",
        supabase.from("fragments_scores").insert({
          ...input,
          ...get_both_user_ids(user),
        })
      );
    },
    mixpanel: {
      event: events_data.complete_fragments,
      people_increment: "Fragments played",
    },
    slack_message: slack_messages.fragments_completed,
  },
  statistics: {
    // @@VUE_TSC_IGNORE@@
    component: () => import("../components/stats.astro"),
    retrieve: async ({ user_id, editions }, { supabase }) => {
      const scores = uniq_by(
        await safe_service_call(
          "supabase",
          supabase
            .from("fragments_scores")
            .select("edition, seconds, hints_taken")
            .eq("user_id", user_id)
            .in("edition", editions)
        ),
        "edition"
      );

      let total_time = 0;
      let fastest_time = Infinity;

      for (const { seconds } of scores) {
        total_time += seconds;
        if (seconds < fastest_time) {
          fastest_time = seconds;
        }
      }

      const { current_streak, highest_streak } = calculate_streaks(
        scores,
        (score) => !score.hints_taken
      );

      return {
        played: scores.length,
        component_props: {
          average_time: total_time / scores.length,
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
        .from("fragments_scores")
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
      supabase.from("fragments_scores").select().eq("user_id", user_id)
    ),
  match_url: default_match_url(
    // @@VUE_TSC_IGNORE@@
    () => import("../components/fragments.astro")
  ),
  metadata: {
    title: "Fragments",
    handle: "fragments",
    icon: { light },
    description: "Put the words back together.",
    accent: "green",
    section: "normal",
    help: () => import("./help.md"),
    disclaimer: {
      show: false,
      version: 0,
    },
  },
});
