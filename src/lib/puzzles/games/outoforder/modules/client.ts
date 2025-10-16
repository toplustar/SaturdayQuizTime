import { z } from "astro/zod";
import { produce } from "immer";
import {
  default_save_state,
  define_puzzle_client_module,
} from "~/lib/puzzles/modules/helpers";

export const outoforder_client_module = define_puzzle_client_module({
  name: "outoforder",
  content_schema: z.object({
    id: z.string(),
    axis: z.object({
      top: z.string(), // Label for the top axis, e.g., "Taller"
      bottom: z.string(), // Label for the bottom axis, e.g., "Shorter"
    }),
    startingOrder: z.array(z.number()), // Array of IDs representing the initial mixed order
    items: z.array(
      z.object({
        position: z.number(), // Unique identifier for each item
        name: z.string(), // Name of the item, e.g., "Statue of Liberty"
        value: z.string(), // Value associated with the item, e.g., height in meters
      })
    ),
    disclaimer: z.string().optional(),
  }),
  action_input_schema: z.object({
    edition: z.string(),
    guesses: z.array(z.array(z.boolean())),
  }),
  save_state: default_save_state,
  game: {
    version: 1,
    migrate: (data) =>
      produce(data, (draft) => {
        if (draft.version === 0) {
          draft.version++;

          let reached_end = false;
          for (let i = 0; i < draft.events.length; i++) {
            const event = draft.events[i];

            if (event.type === "lock" || event.type === "unlock") {
              draft.events.splice(i, 1);
              i--;
              continue;
            }

            if (event.type.startsWith("xstate.")) {
              reached_end ||= true;
              draft.events.splice(i, 1);
              i--;
              continue;
            }
          }

          if (reached_end) {
            draft.events.push({
              type: "guess",
              _internal_force_end: true,
            });
            draft.events.push({ type: "reorder_as_solution" });
          }
        }
      }),
  },
  ui: {
    perfect: "Perfection!",
    great: "Never in doubt!",
    good: "Phewf, that was close!",
    close: "Close, but no cigar",
    average: "Not great, but not terrible either",
    lost: "That is bang out of order!",
  },
});
