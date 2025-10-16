import { produce } from "immer";
import { and, assertEvent, assign, not, setup } from "xstate";
import { is_equal } from "~/lib/core/lodash";

export const artmuddle_machine = setup({
  types: {
    events: {} as
      | {
          type: "swap";
          from?: number;
          to?: number;
          notify_end?: () => void;
        }
      | { type: "giveup"; notify_end?: () => void },
    input: {} as {
      sequence: Array<number>;
    },
    context: {} as {
      sequence: Array<number>;
      solution: Array<number>;
      validity: Array<boolean>;
      moves: number;
      ended: boolean;
      gave_up: boolean;
    },
  },
  actions: {
    swapValues: assign(({ context, event }) => {
      assertEvent(event, "swap");
      return produce(context, (draft) => {
        if (event.from === undefined || event.to === undefined) {
          throw new Error(
            "swapValues requires `from` and `to` parameters. Check your `send` call"
          );
        }

        draft.moves += 1;

        [draft.sequence[event.from], draft.sequence[event.to]] = [
          draft.sequence[event.to],
          draft.sequence[event.from],
        ];

        for (let i = 0; i < draft.sequence.length; i++) {
          draft.validity[i] = draft.sequence[i] === draft.solution[i];
        }
        if (draft.validity.every(Boolean)) {
          draft.ended = true;
        }
      });
    }),
  },
  guards: {
    isEnded: ({ context }) => context.ended,
    isSolutionValid: ({ context, event }) => {
      assertEvent(event, "swap");
      if (event.from === undefined || event.to === undefined) {
        return true;
      }

      const temp_sequence = [...context.sequence];
      [temp_sequence[event.from], temp_sequence[event.to]] = [
        temp_sequence[event.to],
        temp_sequence[event.from],
      ];
      return is_equal(temp_sequence, context.solution);
    },
    hasGivenUp: ({ context }) => context.gave_up,
  },
}).createMachine({
  context: ({ input }) => ({
    sequence: input.sequence,
    solution: Array.from({ length: input.sequence.length }, (_, i) => i + 1),
    validity: Array.from({ length: input.sequence.length }, () => false),
    moves: 0,
    ended: false,
    gave_up: false,
  }),
  id: "Art Muddle",
  initial: "idle",
  states: {
    idle: {
      on: {
        swap: [
          {
            guard: and([not("isEnded"), "isSolutionValid"]),
            target: "idle",
            actions: ["swapValues", ({ event }) => event.notify_end?.()],
          },
          {
            guard: not("isEnded"),
            target: "idle",
            actions: "swapValues",
          },
        ],
        giveup: {
          guard: and([not("isEnded"), not("hasGivenUp")]),
          actions: [
            assign({
              gave_up: true,
              sequence: ({ context }) => [...context.solution],
              validity: ({ context }) =>
                Array.from({ length: context.sequence.length }, () => true),
              ended: true,
            }),
            ({ event }) => event.notify_end?.(),
          ],
          target: "idle",
        },
      },
    },
  },
});
