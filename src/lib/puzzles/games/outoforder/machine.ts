import { produce } from "immer";
import { assign, not, setup } from "xstate";
import type { PuzzleModuleContent } from "~/lib/puzzles/modules/helpers";
import type { outoforder_client_module } from "./modules/client";

interface Input {
  outoforder: PuzzleModuleContent<typeof outoforder_client_module>;
}

export interface Item {
  position: number;
  name: string;
  value: string;
  revealed: "found" | "end" | "none";
  correct: boolean;
}

export interface Context {
  ended: boolean;
  items: Array<Item>;
  guesses_remaining: number;
  guesses: Array<Array<Pick<Item, "position" | "correct">>>;
}

export const outoforder_machine = setup({
  types: {
    events: {} as
      | {
          type: "swap";
          from: number;
          to: number;
        }
      | {
          type: "guess";
          reorder?: () => void;
          // eslint-disable-next-line @typescript-eslint/naming-convention
          _internal_force_end?: boolean;
        }
      | { type: "reorder_as_solution" },
    input: {} as Input,
    context: {} as Context,
  },
  delays: {},
  guards: {
    is_ended: ({ context }) => context.ended,
  },
}).createMachine({
  context: ({ input }) => {
    const { items, startingOrder } = input.outoforder;

    const context: Context = {
      ended: false,
      items: items
        .slice()
        .sort(
          (a, b) =>
            startingOrder.indexOf(a.position) -
            startingOrder.indexOf(b.position)
        )
        .map((e) => ({
          ...e,
          correct: false,
          revealed: "none",
        })),
      guesses_remaining: 3,
      guesses: [],
    };

    return context;
  },
  id: "outoforder",
  initial: "idle",
  states: {
    idle: {
      on: {
        swap: {
          guard: not("is_ended"),
          actions: [
            assign(({ context, event }) =>
              produce(context, (draft) => {
                const arr = draft.items
                  .slice()
                  .map((e, original_index) => ({ ...e, original_index }));

                const _swap = (from: number, to: number) => {
                  const [moved] = arr.splice(from, 1); // Remove the item at 'from'
                  arr.splice(to, 0, moved); // Insert it at 'to'
                };

                // Perform the initial swap
                _swap(event.from, event.to);

                // Create a new array for final placement to prevent duplication issues
                const result: Array<Item & { original_index?: number }> =
                  Array.from({
                    length: arr.length,
                  });

                // Place locked items back in their original positions
                arr.forEach((item) => {
                  if (item.revealed !== "none") {
                    result[item.original_index] = item; // Restore to original index
                  }
                });

                // Fill the rest of the positions with unlocked items in order
                let index = 0;
                arr.forEach((item) => {
                  if (item.revealed === "none") {
                    // Find the next available slot in the result array
                    while (result[index]) {
                      index++;
                    }
                    result[index] = item;
                  }
                });

                // Remove the temporary `original_index` property
                draft.items = result.map(
                  ({
                    original_index,
                    ...e
                  }: Item & { original_index?: number }) => e
                );
              })
            ),
            assign(({ context }) =>
              produce(context, (draft) => {
                for (let index = 0; index < draft.items.length; index++) {
                  const item = draft.items[index];
                  item.correct = item.position === index + 1;
                }
              })
            ),
          ],
        },
        guess: {
          guard: ({ context, event }) => {
            if (event._internal_force_end) {
              return true;
            }

            const a = context.guesses_remaining > 0;

            const last_guess = context.guesses.at(-1);
            const b =
              !last_guess ||
              // Make sure player changed order
              JSON.stringify(last_guess.map((e) => e.position)) !==
                JSON.stringify(context.items.map((e) => e.position));
            return a && b;
          },
          actions: assign(({ context, event }) =>
            produce(context, (draft) => {
              draft.guesses.push(
                draft.items.map((item) => ({
                  position: item.position,
                  correct: item.correct,
                }))
              );
              draft.guesses_remaining--;

              if (!event._internal_force_end && draft.guesses_remaining > 0) {
                for (const item of draft.items) {
                  if (item.revealed === "none" && item.correct) {
                    item.revealed = "found";
                  }
                }
              } else {
                for (const item of draft.items) {
                  if (item.revealed === "none") {
                    item.revealed = "end";
                  }
                }
              }

              if (!draft.items.every((item) => item.revealed !== "none")) {
                return;
              }

              draft.ended = true;
              event.reorder?.();
            })
          ),
        },
        reorder_as_solution: {
          guard: "is_ended",
          actions: assign(({ context }) =>
            produce(context, (draft) => {
              draft.items.sort((a, b) => a.position - b.position);
            })
          ),
        },
      },
    },
  },
});
