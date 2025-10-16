import { and, assign, fromPromise, not, setup } from "xstate";
import type { MigrateMachine } from "./modules/helpers";

export const LATEST_LIFECYCLE_STATE_VERSION = 0;

export const migrate_lifecycle_state: MigrateMachine = (data) => {
  // if (data.version === 1) {
  //   data.events = data.events.map(e => e)
  // }
  return data;
};

export const puzzle_lifecycle_machine = setup({
  types: {
    input: {} as {
      pausable: boolean;
      ended?: boolean;
      timer?: number;
    },
    context: {} as {
      loaded: boolean;
      pausable: boolean;
      ended: boolean;
      timer: number;
    },
    events: {} as
      | { type: "load" }
      | { type: "start" }
      | { type: "end" }
      | { type: "pause" }
      | { type: "resume" }
      | { type: "showHelp" }
      | { type: "onIdle" }
      | { type: "showDisclaimer" },
  },
  actions: {
    incrementTimer: assign({
      timer: ({ context }) => context.timer + 1,
    }),
  },
  guards: {
    isEnded: ({ context }) => context.ended,
    isPausable: ({ context }) => context.pausable,
  },
  delays: {
    oneSecond: 1000,
  },
  actors: {
    handleEndGame: fromPromise((_props: { input: { seconds: number } }) => {
      throw new Error("Not implemented");
    }),
  },
}).createMachine({
  id: "puzzle-lifecycle",
  context: ({ input }) => ({
    pausable: input.pausable,
    ended: input.ended ?? false,
    timer: input.timer ?? 0,
    loaded: false,
  }),
  initial: "waiting",
  on: {
    load: {
      actions: assign({
        loaded: true,
      }),
    },
  },
  states: {
    waiting: {
      on: {
        start: "running",
      },
    },
    running: {
      initial: "playing",
      states: {
        playing: {
          after: {
            // WARNING! renaming any property in the tree around here will require updating the event name at
            // src/lib/puzzles/puzzle/composables/use-puzzle-state-saver.ts#L58
            oneSecond: {
              guard: and(["isPausable", not("isEnded")]),
              actions: "incrementTimer",
              target: "playing",
              reenter: true,
            },
          },
          on: {
            onIdle: {
              guard: and(["isPausable", not("isEnded")]),
              target: "paused.showingPause",
            },
            showHelp: "paused.showingHelp",
            showDisclaimer: "paused.showingDisclaimer",
            pause: {
              guard: and(["isPausable", not("isEnded")]),
              target: "paused.showingPause",
            },
            end: [
              {
                guard: not("isEnded"),
                target: "ended.ending",
              },
              "ended.idle",
            ],
          },
        },
        ended: {
          initial: "idle",
          states: {
            ending: {
              exit: assign({ ended: true }),
              invoke: {
                id: "handleEndGame",
                src: "handleEndGame",
                input: ({ context }) => ({ seconds: context.timer }),
                onDone: "idleDelay",
              },
            },
            idleDelay: {
              after: {
                oneSecond: {
                  target: "idle",
                },
              },
            },
            idle: {
              on: {
                resume: "#puzzle-lifecycle.running.playing",
              },
            },
          },
        },
        paused: {
          initial: "showingPause",
          states: {
            showingPause: {},
            showingHelp: {},
            showingDisclaimer: {},
          },
          on: {
            resume: "playing",
          },
        },
      },
    },
  },
});
