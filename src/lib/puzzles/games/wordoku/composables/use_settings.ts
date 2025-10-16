import {
  use_game_settings,
  type Versioned,
} from "~/lib/puzzles/composables/use_game_settings";
import { wordoku_client_module } from "../modules/client";

export const use_settings = () => {
  return use_game_settings<
    [
      Versioned<
        0,
        {
          mode: "reveal_as_you_go" | "blind";
        }
      >,
    ]
  >({
    module: wordoku_client_module,
    migrate: (settings) => {
      return settings;
    },
    default_value: {
      version: 0,
      mode: "reveal_as_you_go",
    },
    ui: [
      {
        label: "General",
        fields: [
          {
            name: "mode",
            label: "Mode",
            type: "enum",
            options: [
              {
                value: "reveal_as_you_go",
                label: "Reveal as you go",
              },
              {
                value: "blind",
                label: "Expert (reveal once solved)",
              },
            ],
          },
        ],
      },
    ],
  });
};

export type Settings = ReturnType<typeof use_settings>["$type"];
