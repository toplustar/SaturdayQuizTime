import {
  use_game_settings,
  type Versioned,
} from "~/lib/puzzles/composables/use_game_settings";
import { crossword_client_module } from "../modules/client";

export const use_settings = (module_name?: string) => {
  return use_game_settings<
    [
      Versioned<
        0,
        {
          autocheck: boolean;
          skip_filled_cells: boolean;
          go_to_first_empty_cell: boolean;
          go_to_next_word: boolean;
          spacebar: "clear_square" | "toggle_axis";
        }
      >,
      Versioned<
        1,
        {
          autocheck: boolean;
          skip_filled_cells: boolean;
          go_to_first_empty_cell: boolean;
          go_to_next_word: boolean;
          spacebar: "clear_square" | "toggle_axis";
          mobile_keyboard_arrows: "next_clue" | "next_cell";
        }
      >,
      Versioned<
        2,
        {
          autocheck: boolean;
          skip_filled_cells: boolean;
          go_to_first_empty_cell: boolean;
          go_to_next_word: boolean;
          spacebar: "clear_square" | "toggle_axis";
          mobile_keyboard_arrows: "next_clue" | "next_cell";
          show_multi_word_dividers: boolean;
        }
      >,
    ]
  >({
    module: crossword_client_module,
    migrate: (settings) => {
      if (settings.version === 0) {
        settings = {
          ...settings,
          version: 1,
          mobile_keyboard_arrows: "next_clue",
        };
      }
      if (settings.version === 1) {
        settings = {
          ...settings,
          version: 2,
          show_multi_word_dividers: true,
        };
      }
      return settings;
    },
    default_value: {
      version: 2,
      autocheck: false,
      skip_filled_cells: true,
      go_to_first_empty_cell: true,
      go_to_next_word: true,
      spacebar: "toggle_axis",
      mobile_keyboard_arrows: "next_clue",
      show_multi_word_dividers: true,
    },
    ui: (() => {
      const general_fields = [
        {
          name: "autocheck",
          label: "Autocheck",
          type: "boolean" as const,
        },
        {
          name: "skip_filled_cells",
          label: "Skip filled cells",
          type: "boolean" as const,
        },
      ];

      // Only add the multi-word dividers setting for regular crosswords
      if (module_name === "crossword") {
        general_fields.push({
          name: "show_multi_word_dividers",
          label: "Show lines between multi-word answers",
          type: "boolean" as const,
        });
      }

      return [
        {
          label: "General",
          fields: general_fields,
        },
        {
          label: "End of word",
          fields: [
            {
              name: "go_to_first_empty_cell",
              label: "Go to first empty cell",
              type: "boolean",
            },
            {
              name: "go_to_next_word",
              label: "Go to next word",
              type: "boolean",
            },
          ],
        },
        {
          label: "Spacebar",
          fields: [
            {
              name: "spacebar",
              label: "Spacebar",
              type: "enum",
              options: [
                {
                  value: "clear_square",
                  label: "Clear cell",
                },
                {
                  value: "toggle_axis",
                  label: "Toggle axis",
                },
              ],
            },
          ],
        },
        {
          label: "Mobile keyboard arrows",
          fields: [
            {
              name: "mobile_keyboard_arrows",
              label: "Mobile keyboard arrows",
              type: "enum",
              options: [
                {
                  value: "next_clue",
                  label: "Go to next clue",
                },
                {
                  value: "next_cell",
                  label: "Go to next cell",
                },
              ],
            },
          ],
        },
      ];
    })(),
  });
};

export type Settings = ReturnType<typeof use_settings>["$type"];
