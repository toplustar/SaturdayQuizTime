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
import { anagrama_client_module } from "./client";
import light from "./icon.svg?raw";

export const anagrama_server_module = define_puzzle_server_module({
  client: anagrama_client_module,
  action: {
    handler: async (input, { supabase, user }) => {
      await safe_service_call(
        "supabase",
        supabase.from("anagrama_scores").insert({
          ...input,
          ...get_both_user_ids(user),
        })
      );
    },
    mixpanel: {
      event: events_data.complete_anagrama,
      people_increment: "Anagramas played",
    },
    slack_message: slack_messages.anagrama_completed,
  },
  statistics: {
    // @@VUE_TSC_IGNORE@@
    component: () => import("../components/stats.astro"),
    retrieve: async ({ user_id, editions }, { supabase }) => {
      const scores = uniq_by(
        await safe_service_call(
          "supabase",
          supabase
            .from("anagrama_scores")
            .select("edition, seconds, hints_taken")
            .eq("user_id", user_id)
            .in("edition", editions)
        ),
        "edition"
      );

      let total_time = 0;

      for (const { seconds } of scores) {
        total_time += seconds;
      }

      const { current_streak } = calculate_streaks(
        scores,
        (score) => !score.hints_taken
      );

      return {
        played: scores.length,
        component_props: {
          average_time: total_time / scores.length,
          current_streak,
        },
      };
    },
  },
  completion: async ({ user_id, edition }, { supabase }) => {
    const scores = await safe_service_call(
      "supabase",
      supabase
        .from("anagrama_scores")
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
      supabase.from("anagrama_scores").select().eq("user_id", user_id)
    ),
  // @@VUE_TSC_IGNORE@@
  match_url: default_match_url(() => import("../components/anagrama.astro")),
  metadata: {
    title: "Anagrama",
    handle: "anagrama",
    icon: { light },
    description: "Rearrange the letters to solve the anagram.",
    accent: "red",
    section: "normal",
    help: () => import("./help.md"),
    disclaimer: {
      show: false,
      version: 0,
    },
  },
});
