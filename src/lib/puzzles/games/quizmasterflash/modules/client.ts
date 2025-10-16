/* eslint-disable @typescript-eslint/prefer-for-of */
import { z } from "astro/zod";
import { produce } from "immer";
import {
  default_save_state,
  define_puzzle_client_module,
} from "../../../modules/helpers";

export const quizmasterflash_client_module = define_puzzle_client_module({
  name: "quizmasterflash",
  content_schema: z
    .object({
      id: z.string(),
      coordinates: z
        .object({
          latitude: z.number(),
          longitude: z.number(),
        })
        .strict()
        .transform((e) => [e.longitude, e.latitude] as [number, number]),
      location: z.string(),
      clues: z.array(z.string()),
    })
    .strict(),
  action_input_schema: z.object({
    edition: z.string(),
    distance: z.number(),
    guesses: z.number(),
    solved: z.boolean(),
  }),
  save_state: default_save_state,
  game: {
    version: 1,
    migrate: (data) =>
      produce(data, (draft) => {
        if (draft.version === 0) {
          draft.version++;

          for (let i = 0; i < draft.events.length; i++) {
            const event = draft.events[i];

            if (event.type === "submitGuess" && "notifyEnd" in event) {
              event.notify_end = event.notifyEnd;
              delete event.notifyEnd;
            }
          }
        }
      }),
  },
  ui: {
    found: "Perfection!",
    near: "Well done!",
    mid: "Close, but no cigar!",
    far: "Better luck next time!",
  },
});
