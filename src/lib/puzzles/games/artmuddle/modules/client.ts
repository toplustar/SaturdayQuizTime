/* eslint-disable @typescript-eslint/prefer-for-of */
import { z } from "astro/zod";
import type { SchemaContext } from "astro:content";
import { produce } from "immer";
import {
  default_save_state,
  define_puzzle_client_module,
} from "../../../modules/helpers";

export const artmuddle_client_module = define_puzzle_client_module({
  name: "artmuddle",
  content_schema: ({ image }: SchemaContext) =>
    z
      .object({
        id: z.string(),
        title: z.string(),
        artist: z.string(),
        sequence: z.array(z.number()),
        image: image(),
      })
      .strict(),
  action_input_schema: z
    .object({
      edition: z.string(),
      moves: z.number(),
      seconds: z.number(),
      gave_up: z.boolean(),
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
              (event.type === "swap" || event.type === "giveup") &&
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
  },
});
