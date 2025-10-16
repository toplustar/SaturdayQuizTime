import { get_both_user_ids } from "~/lib/auth/usecases/get_both_user_ids";
import { slack_messages } from "~/lib/communications/slack_messages";
import { uniq_by } from "~/lib/core/lodash";
import { safe_service_call } from "~/lib/core/usecases/safe_service_call";
import {
  default_match_url,
  define_puzzle_server_module,
  define_puzzle_server_module_statistics,
  type AnyPuzzleServerModule,
  type PuzzleModuleMetadata,
} from "~/lib/puzzles/modules/helpers";
import { calculate_streaks } from "~/lib/statistics/utils/calculate_streaks";
import { events_data } from "~/lib/tracking/mixpanel_events";
import {
  crossword_client_module,
  crypticcrossword_client_module,
  minicrossword_client_module,
} from "./client";
import crossword_light from "./crossword.svg?raw";
import crypticcrossword_light from "./crypticcrossword.svg?raw";
import minicrossword_light from "./minicrossword.svg?raw";

type CrosswordType = CrosswordClientModule["name"];

type CrosswordClientModule =
  | typeof crossword_client_module
  | typeof crypticcrossword_client_module
  | typeof minicrossword_client_module;
type CrosswordTableName =
  | "cryptic_crossword_scores"
  | "crossword_scores"
  | "mini_crossword_scores";

const create_statistics = (table_name: CrosswordTableName) =>
  define_puzzle_server_module_statistics({
    // @@VUE_TSC_IGNORE@@
    component: () => import("../components/stats.astro"),
    retrieve: async ({ user_id, editions }, { supabase }) => {
      const scores = uniq_by(
        await safe_service_call(
          "supabase",
          supabase
            .from(table_name)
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
  });

const match_url = default_match_url(
  // @@VUE_TSC_IGNORE@@
  () => import("../components/crossword.astro"),
  // @@VUE_TSC_IGNORE@@
  () => import("~/lib/navigation/components/MonoPuzzleFonts.astro")
);

const create_crossword_server_module = <
  TClient extends CrosswordClientModule,
>(config: {
  module_name: CrosswordType;
  table_name: CrosswordTableName;
  title: string;
  handle: string;
  description: string;
  icon: { light: string };
  help: PuzzleModuleMetadata["help"];
  highlight?: string;
  archived?: boolean;
  client_module: TClient;
  action: Pick<AnyPuzzleServerModule["action"], "slack_message" | "mixpanel">;
}) => {
  return define_puzzle_server_module({
    client: config.client_module,
    action: {
      handler: async (input, { supabase, user }) => {
        await safe_service_call(
          "supabase",
          supabase.from(config.table_name).insert({
            ...input,
            ...get_both_user_ids(user),
          })
        );
      },
      mixpanel: config.action.mixpanel,
      slack_message: config.action.slack_message,
    },
    statistics: create_statistics(config.table_name),
    completion: async ({ user_id, edition }, { supabase }) => {
      const scores = await safe_service_call(
        "supabase",
        supabase
          .from(config.table_name)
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
        supabase.from(config.table_name).select().eq("user_id", user_id)
      ),
    match_url,
    metadata: {
      title: config.title,
      handle: config.handle,
      section: "crosswords",
      icon: config.icon,
      description: config.description,
      accent: "yellow",
      help: config.help,
      ...(config.highlight ? { highlight: config.highlight } : {}),
      ...(config.archived ? { archived: config.archived } : {}),
      disclaimer: {
        show: false,
        version: 0,
      },
    },
  });
};

// Usage examples
export const crossword_server_module = create_crossword_server_module({
  module_name: "crossword",
  table_name: "crossword_scores",
  title: "The Crossword",
  handle: "crossword",
  description: "A puzzle that grows in size throughout the month.",
  icon: { light: crossword_light },
  help: () => import("./help.md"),
  client_module: crossword_client_module,
  action: {
    mixpanel: {
      event: events_data.complete_crossword,
      people_increment: "Crosswords played",
    },
    slack_message: slack_messages.crossword_completed,
  },
});

export const crypticcrossword_server_module = create_crossword_server_module({
  module_name: "crypticcrossword",
  table_name: "cryptic_crossword_scores",
  title: "Cryptic Crossword",
  handle: "cryptic-crossword",
  description: "For lovers of brain-teasing wordplay.",
  icon: { light: crypticcrossword_light },
  help: () => import("./help-cryptic.md"),
  archived: true,
  client_module: crypticcrossword_client_module,
  action: {
    mixpanel: {
      event: events_data.complete_crypticcrossword,
      people_increment: "Cryptic Crosswords played",
    },
    slack_message: slack_messages.crypticcrossword_completed,
  },
});

export const minicrossword_server_module = create_crossword_server_module({
  module_name: "minicrossword",
  table_name: "mini_crossword_scores",
  title: "The Mini",
  handle: "mini-crossword",
  description: "A bite-sized crossword to solve in seconds.",
  icon: { light: minicrossword_light },
  help: () => import("./help.md"),
  highlight: "New!",
  client_module: minicrossword_client_module,
  action: {
    mixpanel: {
      event: events_data.complete_minicrossword,
      people_increment: "Mini Crosswords played",
    },
    slack_message: slack_messages.minicrossword_completed,
  },
});
