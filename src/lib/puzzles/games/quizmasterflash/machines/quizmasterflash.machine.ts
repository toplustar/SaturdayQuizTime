import { produce } from "immer";
import { and, assertEvent, assign, not, setup } from "xstate";
import type { Clue, Coordinates } from "../types";

interface Input {
  clues: Array<string>;
  solution: {
    coordinates: Coordinates;
    location: string;
  };
}

export type Context = {
  clues: Array<Clue>;
  index: number;
  suggested_guess: Coordinates | null;
  ended: boolean;
  initial_guess_made: boolean;
  initial_guess: Coordinates | null;
} & Pick<Input, "solution">;

export const quizmasterflash_machine = setup({
  types: {
    events: {} as
      | { type: "showPreviousClue" }
      | { type: "showNextClue" }
      | { type: "suggestGuess"; coordinates: Coordinates | null }
      | { type: "submitGuess"; notify_end?: () => void },
    input: {} as Input,
    context: {} as Context,
  },
  guards: {
    isCurrentClueFirst: ({ context }) => context.index === 1,
    isCurrentClueLast: ({ context }) =>
      context.index === context.clues.length - 1,
    revealedAllClues: ({ context }) =>
      context.clues.every((clue) => clue.revealed),
    isEnded: ({ context }) => context.ended,
    hasSuggestedGuess: ({ context }) => !!context.suggested_guess,
    isGuessExact: ({ context, event }) => {
      assertEvent(event, "submitGuess");

      const a = context.solution.coordinates;
      const b = context.suggested_guess!;

      return a[0] === b[0] && a[1] === b[1];
    },
    isNextClueRevealed: ({ context }) =>
      context.clues[context.index + 1].revealed,
  },
  actions: {
    decreaseIndex: assign({
      index: ({ context }) => context.index - 1,
    }),
    increaseIndex: assign({
      index: ({ context }) => context.index + 1,
    }),
    end: assign(({ context, event }) => {
      assertEvent(event, "submitGuess");

      event.notify_end?.();

      return produce(context, (draft) => {
        draft.ended = true;
      });
    }),
  },
}).createMachine({
  id: "quizmasterflashMachine",
  context: ({ input }) => ({
    clues: [
      {
        text: "",
        revealed: true,
        coordinates: null,
      },
      ...input.clues.map((text) => ({
        text,
        revealed: false,
        coordinates: null,
      })),
    ],
    index: 0,
    suggested_guess: null,
    solution: input.solution,
    ended: false,
    initial_guess_made: false,
    initial_guess: null,
  }),
  initial: "idle",
  states: {
    idle: {
      on: {
        showPreviousClue: {
          guard: not("isCurrentClueFirst"),
          actions: "decreaseIndex",
          target: "idle",
        },
        showNextClue: {
          guard: and([not("isCurrentClueLast"), "isNextClueRevealed"]),
          actions: ["increaseIndex"],
          target: "idle",
        },
        suggestGuess: {
          guard: not("isEnded"),
          actions: [
            assign(({ context, event }) =>
              produce(context, (draft) => {
                draft.suggested_guess = event.coordinates;
              })
            ),
          ],
          target: "idle",
        },
        submitGuess: [
          // is last clue
          {
            guard: and([
              not("isEnded"),
              "hasSuggestedGuess",
              "revealedAllClues",
            ]),
            actions: [
              assign(({ context }) =>
                produce(context, (draft) => {
                  // has suggest guess AND is current clue last
                  //get last clue index
                  const index = draft.clues.findLastIndex((e) => e.revealed);
                  draft.clues[index].coordinates = draft.suggested_guess;
                  draft.suggested_guess = null;
                })
              ),
              "end",
            ],
            target: "idle",
          },
          //not last clue, but guess is exact
          {
            guard: and([
              not("isEnded"),
              "hasSuggestedGuess",
              not("revealedAllClues"),
              "isGuessExact",
            ]),
            actions: [
              assign(({ context }) =>
                produce(context, (draft) => {
                  // has suggest guess AND is guess exact
                  draft.clues[draft.index].coordinates = draft.suggested_guess;
                  draft.suggested_guess = null;
                  for (const clue of draft.clues) {
                    clue.revealed ||= true;
                  }
                })
              ),
              "end",
            ],
            target: "idle",
          },
          //not last clue, not exact
          {
            guard: and([
              not("isEnded"),
              "hasSuggestedGuess",
              not("revealedAllClues"),
              not("isGuessExact"),
            ]),
            actions: [
              assign(({ context }) =>
                produce(context, (draft) => {
                  // has suggest guess AND is not guess exact AND is not current clue last
                  const index = draft.clues.findLastIndex((e) => e.revealed);
                  draft.clues[index].coordinates = draft.suggested_guess;
                  draft.index = index + 1;
                  draft.clues[draft.index].revealed = true;
                  draft.suggested_guess = null;
                })
              ),
            ],
            target: "idle",
          },
        ],
      },
    },
  },
});
