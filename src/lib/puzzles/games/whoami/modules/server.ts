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
import { whoami_client_module } from "./client";
import light from "./icon.svg?raw";

export const whoami_server_module = define_puzzle_server_module({
  client: whoami_client_module,
  action: {
    handler: async ({ edition, guesses }, { supabase, user }) => {
      await safe_service_call(
        "supabase",
        supabase.from("whoami_scores").insert({
          edition,
          score_key: JSON.stringify(guesses),
          ...get_both_user_ids(user),
        })
      );
    },
    mixpanel: {
      event: events_data.complete_whoami,
      people_increment: "Who Am Is played",
    },
    slack_message: slack_messages.whoami_completed,
  },
  statistics: {
    // @@VUE_TSC_IGNORE@@
    component: () => import("../components/stats.astro"),
    retrieve: async ({ user_id, editions }, { supabase }) => {
      const scores = uniq_by(
        await safe_service_call(
          "supabase",
          supabase
            .from("whoami_scores")
            .select("edition, score_key")
            .eq("user_id", user_id)
            .in("edition", editions)
        ),
        "edition"
      );

      let total_correct_guesses = 0;
      let total_clues_to_answer_correctly = 0;
      let correct_attempts = 0;

      const parse_score_key = (key: string) =>
        JSON.parse(key) as Array<"s" | "x" | "c" | "-">;

      for (const { score_key } of scores) {
        const data = parse_score_key(score_key);
        let clues_for_this_answer = 0;

        for (const char of data) {
          clues_for_this_answer++;
          if (char === "c") {
            total_correct_guesses++;
            total_clues_to_answer_correctly += clues_for_this_answer;
            correct_attempts++;
            // Stop counting clues after the first correct guess
            break;
          }
        }
      }

      const { current_streak, highest_streak } = calculate_streaks(
        scores,
        (score) => {
          const data = parse_score_key(score.score_key);
          return data.some((char) => char === "c"); // Include scores with at least one correct guess
        }
      );

      return {
        played: scores.length,
        component_props: {
          average_correct_guesses: total_correct_guesses / scores.length,
          average_clues_to_answer_correctly: correct_attempts
            ? Math.round(total_clues_to_answer_correctly / correct_attempts)
            : 0,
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
        .from("whoami_scores")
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
      supabase.from("whoami_scores").select().eq("user_id", user_id)
    ),
  // @@VUE_TSC_IGNORE@@
  match_url: default_match_url(() => import("../components/whoami.astro")),
  metadata: {
    title: "Who Am I?",
    handle: "who-am-i",
    icon: { light },
    description: "Name the famous person in six clues.",
    accent: "purple",
    section: "popular",
    help: () => import("./help.md"),
    disclaimer: {
      show: false,
      version: 0,
    },
  },
});
