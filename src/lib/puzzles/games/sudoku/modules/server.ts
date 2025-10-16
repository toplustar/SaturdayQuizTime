import { get_both_user_ids } from "~/lib/auth/usecases/get_both_user_ids";
import { slack_messages } from "~/lib/communications/slack_messages";
import { safe_service_call } from "~/lib/core/usecases/safe_service_call";
import { calculate_streaks } from "~/lib/statistics/utils/calculate_streaks";
import { events_data } from "~/lib/tracking/mixpanel_events";
import { define_puzzle_server_module } from "../../../modules/helpers";
import { DIFFICULTIES, type Difficulty } from "../constants";
import { sudoku_client_module } from "./client";
import light from "./icon.svg?raw";

export const sudoku_server_module = define_puzzle_server_module({
  client: sudoku_client_module,
  action: {
    handler: async (input, { supabase, user }) => {
      await safe_service_call(
        "supabase",
        supabase.from("sudoku_scores").insert({
          ...input,
          ...get_both_user_ids(user),
        })
      );
    },
    mixpanel: {
      event: events_data.complete_sudoku,
      people_increment: "Sudokus played",
    },
    slack_message: slack_messages.sudoku_completed,
  },
  statistics: {
    // @@VUE_TSC_IGNORE@@
    component: () => import("../components/stats.astro"),
    retrieve: async ({ user_id, editions }, { supabase }) => {
      const all_scores = await safe_service_call(
        "supabase",
        supabase
          .from("sudoku_scores")
          .select("edition, difficulty, seconds, hints_taken")
          .eq("user_id", user_id)
          .in("edition", editions)
      );

      const seen = new Set<string>();
      const scores = all_scores.filter((score) => {
        const key = `${score.edition}${score.difficulty}`;
        if (seen.has(key)) {
          return false;
        }
        seen.add(key);
        return true;
      });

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
        .from("sudoku_scores")
        .select("id")
        .eq("user_id", user_id)
        .eq("edition", edition)
        .limit(DIFFICULTIES.length)
    );

    if (scores.length === 0) {
      return false;
    }

    if (scores.length === DIFFICULTIES.length) {
      return true;
    }

    return {
      amount: scores.length,
      total: DIFFICULTIES.length,
    };
  },
  scores: ({ user_id }, { supabase }) =>
    safe_service_call(
      "supabase",
      supabase.from("sudoku_scores").select().eq("user_id", user_id)
    ),
  match_url: ({ metadata, slug }) => {
    const segments = slug.split("/");

    if (segments.length > 2) {
      return {
        matched: false,
      };
    }

    if (segments[0] !== metadata.handle) {
      return {
        matched: false,
      };
    }

    if (segments.length === 1) {
      return {
        matched: true,
        type: "custom",
        metadata,
        // @@VUE_TSC_IGNORE@@
        component: () => import("../components/sudoku_index.astro"),
      };
    }

    if (!(DIFFICULTIES as unknown as Array<string>).includes(segments[1])) {
      return {
        matched: false,
      };
    }

    return {
      matched: true,
      data: {
        difficulty: segments[1] as Difficulty,
      },
      metadata,
      type: "puzzle",
      // @@VUE_TSC_IGNORE@@
      component: () => import("../components/sudoku.astro"),
      // @@VUE_TSC_IGNORE@@
      head: () => import("~/lib/navigation/components/MonoPuzzleFonts.astro"),
    };
  },
  metadata: {
    title: "Sudoku",
    handle: "sudoku",
    icon: { light },
    description: "It's a numbers game.",
    accent: "beige",
    section: "normal",
    help: () => import("./help.md"),
    disclaimer: {
      show: false,
      version: 0,
    },
  },
});
