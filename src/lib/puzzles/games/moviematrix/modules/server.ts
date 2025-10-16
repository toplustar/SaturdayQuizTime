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
import { moviematrix_client_module } from "./client";
import light from "./icon.svg?raw";

export const moviematrix_server_module = define_puzzle_server_module({
  client: moviematrix_client_module,
  action: {
    handler: async (input, { supabase, user }) => {
      await safe_service_call(
        "supabase",
        supabase.from("moviematrix_scores").insert({
          ...input,
          ...get_both_user_ids(user),
        })
      );
    },
    mixpanel: {
      event: events_data.complete_moviematrix,
      people_increment: "Movie Matrices played",
    },
    slack_message: slack_messages.moviematrix_completed,
  },
  statistics: {
    // @@VUE_TSC_IGNORE@@
    component: () => import("../components/stats.astro"),
    retrieve: async ({ user_id, editions }, { supabase }) => {
      const scores = uniq_by(
        await safe_service_call(
          "supabase",
          supabase
            .from("moviematrix_scores")
            .select("edition, moves")
            .eq("user_id", user_id)
            .in("edition", editions)
        ),
        "edition"
      );

      let total_moves = 0;

      for (const { moves } of scores) {
        total_moves += moves;
      }

      const { current_streak } = calculate_streaks(scores, () => true);

      return {
        played: scores.length,
        component_props: {
          average_moves: total_moves / scores.length,
          current_streak,
        },
      };
    },
  },
  completion: async ({ user_id, edition }, { supabase }) => {
    const scores = await safe_service_call(
      "supabase",
      supabase
        .from("moviematrix_scores")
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
      supabase.from("moviematrix_scores").select().eq("user_id", user_id)
    ),
  match_url: default_match_url(
    // @@VUE_TSC_IGNORE@@
    () => import("../components/moviematrix.astro")
  ),
  metadata: {
    title: "Movie Matrix",
    handle: "movie-matrix",
    icon: { light },
    description: "Connect the clues to find all four films.",
    accent: "gold",
    section: "popular",
    help: () => import("./help.md"),
    disclaimer: {
      show: false,
      version: 0,
    },
  },
});
