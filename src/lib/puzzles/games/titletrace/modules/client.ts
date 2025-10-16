import { z } from "astro/zod";
import { produce } from "immer";
import {
  default_save_state,
  define_puzzle_client_module,
} from "../../../modules/helpers";

export const titletrace_client_module = define_puzzle_client_module({
  name: "titletrace",
  content_schema: z
    .object({
      id: z.string(),
      solution: z.string(),
      clues: z.array(z.string()),
      first_sentence: z.string(),
      article_url: z.string(),
    })
    .strict(),
  action_input_schema: z
    .object({
      edition: z.string(),
      clues_revealed: z.number(),
      solved: z.boolean(),
      letters_revealed: z.number(),
    })
    .strict(),
  save_state: default_save_state,
  game: {
    version: 1,
    migrate: (data) =>
      produce(data, (draft) => {
        if (draft.version === 0) {
          draft.version++;
        }
      }),
  },
  ui: {
    one_clue_revealed: "Genius!",
    two_clues_revealed: "Magnifique!",
    three_clues_revealed: "Admirable!",
    four_clues_revealed: "Great!",
    five_clues_revealed: "Phewf!",
    gave_up: "Better luck next time!",
  },
});
