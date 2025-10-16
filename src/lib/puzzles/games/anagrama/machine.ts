import { produce } from "immer";
import { and, assign, not, setup } from "xstate";

const clean_string = (str: string) =>
  [...str.toLowerCase()].filter((e) => e !== " ");

export const anagrama_machine = setup({
  types: {
    input: {} as {
      anagram: string;
      solution: string;
    },
    context: {} as {
      chars: Array<{
        content: string;
        guess_index?: number;
      }>;
      guess: Array<{
        content: string;
        valid?: boolean;
      }>;
      solution: Array<string>;
      has_checked: boolean;
    },
    events: {} as
      | { type: "reset" }
      | {
          type: "addSpace";
        }
      | {
          type: "addLetter";
          index: number;
          notify_end?: () => void;
        }
      | { type: "removeCharacter" }
      | { type: "check" },
  },
  actions: {
    addSpace: assign(({ context }) =>
      produce(context, (draft) => {
        draft.guess.push({ content: " " });
      })
    ),
    removeCharacter: assign(({ context }) =>
      produce(context, (draft) => {
        const index = draft.guess.length - 1;
        const char = draft.guess.pop();
        if (char?.content !== " ") {
          draft.chars.find((e) => e.guess_index === index)!.guess_index =
            undefined;
        }
      })
    ),
    resetGuess: assign(({ context }) =>
      produce(context, (draft) => {
        draft.guess = [];
        for (const char of draft.chars) {
          char.guess_index = undefined;
        }
      })
    ),
    addLetter: assign(({ context }, { index }: { index: number }) =>
      produce(context, (draft) => {
        const char = draft.chars[index];
        const i = draft.guess.push({ content: char.content }) - 1;
        char.guess_index = i;
      })
    ),
    showHints: assign(({ context }) =>
      produce(context, (draft) => {
        draft.has_checked ||= true;

        let offset = 0;
        for (let index = 0; index < draft.guess.length; index++) {
          const char = draft.guess[index];

          if (char.content === " ") {
            offset++;
            continue;
          }

          char.valid = draft.solution[index - offset] === char.content;
        }
      })
    ),
    hideHints: assign(({ context }) =>
      produce(context, (draft) => {
        for (const char of draft.guess) {
          char.valid = undefined;
        }
      })
    ),
  },
  guards: {
    isGuessValid: ({ context }, params: { index?: number } = {}) => {
      const a = [
        ...context.guess,
        ...(params.index !== undefined
          ? [{ content: context.chars[params.index].content }]
          : []),
      ]
        .map(({ content }) => content)
        .filter((e) => e !== " ")
        .join("")
        .toLowerCase();
      const b = context.solution.join("").toLowerCase();

      return a === b;
    },
    isGuessEmpty: ({ context }) =>
      context.guess.filter((e) => e.content !== " ").length === 0,
    isLastGuessCharacterASpace: ({ context }) =>
      context.guess.at(-1)?.content === " ",
    isCharUsed: ({ context }, { index }: { index: number }) =>
      context.chars[index].guess_index !== undefined,
  },
}).createMachine({
  id: "anagrama",
  context: ({ input }) => ({
    chars: clean_string(input.anagram).map((content) => ({ content })),
    guess: [],
    solution: clean_string(input.solution),
    has_checked: false,
  }),
  initial: "idle",
  states: {
    idle: {
      on: {
        addSpace: {
          guard: and([
            not("isGuessValid"),
            not("isGuessEmpty"),
            not("isLastGuessCharacterASpace"),
          ]),
          actions: ["addSpace", "hideHints"],
          target: "idle",
        },
        removeCharacter: {
          guard: and([not("isGuessValid"), not("isGuessEmpty")]),
          actions: ["removeCharacter", "hideHints"],
          target: "idle",
        },
        reset: {
          guard: and([not("isGuessValid"), not("isGuessEmpty")]),
          actions: ["resetGuess", "hideHints"],
          target: "idle",
        },
        addLetter: [
          {
            guard: and([
              not({
                // @ts-expect-error XState has a type issue
                type: "isCharUsed",
                // @ts-expect-error XState has a type issue
                params: ({ event }) => ({ index: event.index }),
              }),
              {
                // @ts-expect-error XState has a type issue
                type: "isGuessValid",
                // @ts-expect-error XState has a type issue
                params: ({ event }) => ({ index: event.index }),
              },
            ]),
            actions: [
              {
                type: "addLetter",
                params: ({ event }) => ({ index: event.index }),
              },
              ({ event }) => event.notify_end?.(),
              "hideHints",
            ],
            target: "idle",
          },
          {
            guard: and([
              not({
                // @ts-expect-error XState has a type issue
                type: "isCharUsed",
                // @ts-expect-error XState has a type issue
                params: ({ event }) => ({ index: event.index }),
              }),
              not({
                // @ts-expect-error XState has a type issue
                type: "isGuessValid",
                // @ts-expect-error XState has a type issue
                params: ({ event }) => ({ index: event.index }),
              }),
            ]),
            actions: [
              {
                type: "addLetter",
                params: ({ event }) => ({ index: event.index }),
              },
              "hideHints",
            ],
            target: "idle",
          },
        ],
        check: {
          guard: and([not("isGuessValid"), not("isGuessEmpty")]),
          actions: "showHints",
          target: "idle",
        },
      },
    },
  },
});
