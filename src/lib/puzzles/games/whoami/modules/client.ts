/* eslint-disable @typescript-eslint/prefer-for-of */
import { z } from "astro/zod";
import { produce } from "immer";
import {
  default_save_state,
  define_puzzle_client_module,
} from "../../../modules/helpers";

export const whoami_client_module = define_puzzle_client_module({
  name: "whoami",
  content_schema: z
    .object({
      id: z.string(),
      solution: z.string(),
      clues: z.array(z.string()),
      misspellings: z.array(z.string()),
    })
    .strict(),
  action_input_schema: z
    .object({
      edition: z.string(),
      guesses: z.array(z.string()),
    })
    .strict(),
  save_state: default_save_state,
  game: {
    version: 1,
    migrate: (data) =>
      produce(data, (draft) => {
        if (draft.version === 0) {
          draft.version++;

          for (let i = 0; i < draft.events.length; i++) {
            const event = draft.events[i];

            if (
              (event.type === "guess" || event.type === "giveup") &&
              "notifyEnd" in event
            ) {
              event.notify_end = event.notifyEnd;
              delete event.notifyEnd;
            }
          }
        }
      }),
  },
  ui: {
    won: "Well done!",
    lost: "Better luck next time",
  },
});
