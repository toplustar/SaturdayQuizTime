/* eslint-disable @typescript-eslint/prefer-for-of */
import { z } from "astro/zod";
import { produce } from "immer";
import {
  default_save_state,
  define_puzzle_client_module,
} from "~/lib/puzzles/modules/helpers";

const GRID_SIZE = 25;

export const fragments_client_module = define_puzzle_client_module({
  name: "fragments",
  content_schema: z
    .object({
      id: z.string(),
      theme: z.string(),
      start_sequence: z.array(z.number()).length(GRID_SIZE),
      entries: z.array(z.string()),
      tiles: z.array(z.string()).length(GRID_SIZE),
    })
    .superRefine(({ entries, tiles }, ctx) => {
      const copy = entries.map((e) => e.toLowerCase().replaceAll(" ", ""));
      // We check if all tiles can be found in entries
      for (const tile of tiles) {
        const index = copy.findIndex((e) => e.includes(tile));
        if (index === -1) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Tile "${tile}" could not be found in entries`,
          });
          continue;
        }
        copy[index] = copy[index].replace(tile, "");
      }
      // We check all words have been consumed
      for (let i = 0; i < copy.length; i++) {
        if (copy[i] !== "") {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Word "${i}" can't be completed, missing tiles (remaining: "${copy}")`,
          });
        }
      }
    }),
  action_input_schema: z
    .object({
      edition: z.string(),
      seconds: z.number(),
      hints_taken: z.boolean(),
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

            if (event.type === "clear" && "notifyEnd" in event) {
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
