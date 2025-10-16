import { produce } from "immer";
import { assign, fromPromise, not, setup } from "xstate";
import { fire_confetti } from "../../../confetti";

interface Input {
  send_guess: (value: string) => void;
}

interface Context extends Input {
  guess: string;
  open: boolean;
  valid: boolean | null;
}

export const guess_form_machine = setup({
  types: {
    events: {} as
      | { type: "update"; value: string }
      | { type: "submit" }
      | { type: "open" }
      | { type: "close" },
    input: {} as Input,
    context: {} as Context,
  },
  actors: {
    guessChecker: fromPromise(
      async (_props: { input: { guess: string } }): Promise<boolean> => {
        throw new Error("Not implemented");
      }
    ),
  },
  guards: {
    isGuessEmpty: ({ context }) => context.guess.trim().length === 0,
  },
  delays: {
    TWO_SECONDS: 2000,
    HALF_A_SECOND: 500,
  },
}).createMachine({
  id: "guessForm",
  context: ({ input }) => ({
    guess: "",
    open: false,
    valid: null,
    send_guess: input.send_guess,
  }),
  initial: "closed",
  states: {
    closed: {
      on: {
        open: {
          target: "opened",
          actions: assign({
            open: true,
          }),
        },
      },
    },
    opened: {
      initial: "idle",
      states: {
        idle: {
          on: {
            update: {
              actions: assign({
                guess: ({ event }) => event.value,
              }),
              target: "idle",
            },
            submit: {
              guard: not("isGuessEmpty"),
              target: "checking",
            },
            close: {
              actions: assign({
                guess: "",
                open: false,
                valid: null,
              }),
              target: "#guessForm.closed",
            },
          },
        },
        checking: {
          tags: ["submitting"],
          invoke: {
            id: "guessChecker",
            src: "guessChecker",
            input: ({ context }) => ({
              guess: context.guess,
            }),
            onDone: {
              actions: assign(({ context, event: { output: valid } }) =>
                produce(context, (draft) => {
                  if (valid) {
                    fire_confetti();
                  }
                  draft.valid = valid;
                })
              ),
              target: "checked",
            },
          },
        },
        checked: {
          tags: ["submitting"],
          after: {
            TWO_SECONDS: "ended",
          },
        },
        ended: {
          type: "final",
        },
      },
      onDone: {
        actions: [
          assign({
            open: false,
            valid: null,
          }),
        ],
        target: "closing",
      },
    },
    closing: {
      after: {
        HALF_A_SECOND: {
          actions: assign(({ context }) =>
            produce(context, (draft) => {
              draft.send_guess(draft.guess.trim());
              draft.guess = "";
            })
          ),
          target: "closed",
        },
      },
    },
  },
});
