import { produce } from "immer";
import { and, assertEvent, assign, not, setup } from "xstate";

export const cryptex_machine = setup({
  types: {
    input: {} as {
      columns: Array<Array<string>>;
      solution: string;
    },
    context: {} as {
      moves: number;
      columns: Array<Array<string>>;
      indices: Array<number>;
      solution: string;
      ended: boolean;
      hints_used: number;
      correct_letters: number;
      show_hints: boolean;
    },
    events: {} as
      | { type: "showHints" }
      | {
          type: "updateIndex";
          column_index: number;
          index: number;
          notify_end?: () => void;
        },
  },
  actions: {
    addMove: assign({
      moves: ({ context }) => context.moves + 1,
    }),
    hideHints: assign({
      show_hints: false,
    }),
    showHints: assign(({ context }) =>
      produce(context, (draft) => {
        draft.hints_used += 1;
        draft.correct_letters = 0;
        for (let i = 0; i < draft.columns.length; i++) {
          const column = draft.columns[i];
          const index = draft.indices[i];
          const solution = draft.solution[i];
          if (column[index] === solution) {
            draft.correct_letters += 1;
          }
        }
        draft.show_hints = true;
      })
    ),
    updateIndex: assign(({ context, event }) => {
      assertEvent(event, "updateIndex");

      return produce(context, (draft) => {
        draft.indices[event.column_index] = event.index;
      });
    }),
    end: assign(({ event }) => {
      //we want to set a timeout here to allow for the piece to animate into

      assertEvent(event, "updateIndex");

      event.notify_end?.();

      return {
        ended: true,
      };
    }),
  },
  guards: {
    ended: ({ context }) => context.ended,
    solutionValid: ({ context, event }) => {
      assertEvent(event, "updateIndex");

      const temp_context = produce(context, (draft) => {
        draft.indices[event.column_index] = event.index;
      });

      for (let i = 0; i < temp_context.columns.length; i++) {
        const column = temp_context.columns[i];
        const index = temp_context.indices[i];
        const solution = temp_context.solution[i];
        if (column[index] !== solution) {
          return false;
        }
      }
      return true;
    },
  },
}).createMachine({
  id: "cryptex",
  context: ({ input }) => ({
    moves: 0,
    columns: input.columns,
    indices: Array.from({ length: input.columns.length }, () => 0),
    solution: input.solution,
    ended: false,
    hints_used: 0,
    correct_letters: 0,
    show_hints: false,
  }),
  initial: "idle",
  states: {
    idle: {
      on: {
        updateIndex: [
          {
            guard: and([not("ended"), not("solutionValid")]),
            actions: ["updateIndex", "hideHints", "addMove"],
            target: "idle",
          },
          {
            guard: and([not("ended"), "solutionValid"]),
            actions: ["updateIndex", "hideHints", "addMove", "end"],
            target: "idle",
          },
        ],
        showHints: {
          guard: not("ended"),
          actions: "showHints",
          target: "idle",
        },
      },
    },
  },
});
