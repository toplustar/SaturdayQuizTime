import { produce } from "immer";
import { and, assertEvent, assign, not, setup } from "xstate";
import type { Clue } from "../types";

export const whoami_machine = setup({
  types: {
    input: {} as {
      clues: Array<string>;
      solutions: Array<string>;
    },
    context: {} as {
      clues: Array<Clue>;
      index: number;
      solutions: Array<string>;
    },
    events: {} as
      | {
          type: "guess";
          guess: string;
          notify_end?: () => void;
        }
      | {
          type: "giveup";
          notify_end?: () => void;
        }
      | { type: "showNextClue" }
      | { type: "showPreviousClue" }
      | { type: "checkGuess"; guess: string },
  },
  actions: {
    decreaseIndex: assign({ index: ({ context }) => context.index - 1 }),
    increaseIndex: assign({ index: ({ context }) => context.index + 1 }),
    revealCurrentClue: assign(({ context }) =>
      produce(context, (draft) => {
        draft.clues[draft.index].revealed ||= true;
      })
    ),
    sendEnd: ({ event }) => {
      assertEvent(event, ["guess", "giveup"]);
      event.notify_end?.();
    },
    skipClueAnswer: assign(({ context }, { index }: { index: number }) =>
      produce(context, (draft) => {
        const current_clue = draft.clues[index];
        if (current_clue.answer.type === "pending") {
          current_clue.answer = { type: "skipped" };
        }
      })
    ),
    guessAnswer: assign(({ context, event }) => {
      assertEvent(event, "guess");

      return produce(context, (draft) => {
        const valid = draft.solutions.includes(
          event.guess.toLowerCase().trim()
        );
        const first_unanswered_clue_index = draft.clues.findIndex(
          (e) => e.answer.type === "pending"
        );

        draft.clues[first_unanswered_clue_index].answer = {
          type: "answered",
          valid,
          value: event.guess,
        };

        if (!valid && first_unanswered_clue_index < draft.clues.length - 1) {
          draft.index = first_unanswered_clue_index + 1;
        }
      });
    }),
  },
  guards: {
    isCurrentClueFirst: ({ context }) => context.index === 0,
    isCurrentClueLast: ({ context }) =>
      context.index === context.clues.length - 1,
    isAnswerCorrect: ({ context, event }) => {
      assertEvent(event, ["guess", "checkGuess"]);
      return context.solutions.includes(event.guess.toLowerCase().trim());
    },
    areAllCluesRevealed: ({ context }) =>
      context.clues.every((c) => c.revealed),
    areAllCluesAnswered: ({ context }) =>
      context.clues.every((c) => c.answer.type !== "pending"),
    isOneGuessRemaining: ({ context }) =>
      context.clues.filter((c) => c.answer.type === "pending").length === 1,
    isAnswerFound: ({ context }) =>
      context.clues.some((c) => c.answer.type === "answered" && c.answer.valid),
  },
}).createMachine({
  id: "whoami",
  context: ({ input }) => ({
    clues: input.clues.map((text, i) => ({
      text,
      revealed: i === 0,
      answer: { type: "pending" },
    })),
    index: 0,
    solutions: input.solutions.map((s) => s.toLowerCase()),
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
        showNextClue: [
          {
            guard: and([not("isCurrentClueLast"), not("isAnswerFound")]),
            actions: [
              {
                type: "skipClueAnswer",
                params: ({ context }) => ({ index: context.index }),
              },
              "increaseIndex",
              "revealCurrentClue",
            ],
            target: "idle",
          },
          {
            guard: and([not("isCurrentClueLast"), "isAnswerFound"]),
            actions: ["increaseIndex", "revealCurrentClue"],
            target: "idle",
          },
        ],
        giveup: {
          guard: and([
            "areAllCluesRevealed",
            not("areAllCluesAnswered"),
            not("isAnswerFound"),
          ]),
          actions: [
            {
              type: "skipClueAnswer",
              params: ({ context }) => ({ index: context.clues.length - 1 }),
            },
            "sendEnd",
          ],
          target: "idle",
        },
        guess: [
          {
            guard: and([
              "isCurrentClueLast",
              not("areAllCluesAnswered"),
              not("isAnswerFound"),
            ]),
            actions: ["guessAnswer", "sendEnd"],
            target: "idle",
          },
          {
            guard: and([
              not("isCurrentClueLast"),
              not("isAnswerCorrect"),
              not("areAllCluesAnswered"),
              not("isAnswerFound"),
              "isOneGuessRemaining",
            ]),
            actions: ["guessAnswer", "sendEnd"],
            target: "idle",
          },
          {
            guard: and([
              not("isCurrentClueLast"),
              not("isAnswerCorrect"),
              not("areAllCluesAnswered"),
              not("isAnswerFound"),
            ]),
            actions: ["guessAnswer", "revealCurrentClue"],
            target: "idle",
          },
          {
            guard: and([
              not("isCurrentClueLast"),
              "isAnswerCorrect",
              not("areAllCluesAnswered"),
              not("isAnswerFound"),
            ]),
            actions: ["guessAnswer", "sendEnd"],
            target: "idle",
          },
        ],
        checkGuess: {
          guard: "isAnswerCorrect",
          target: "idle",
        },
      },
    },
  },
});
