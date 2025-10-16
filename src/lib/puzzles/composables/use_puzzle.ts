import {
  StorageSerializers,
  useEventListener,
  useIdle,
  useStorage,
  useWindowFocus,
} from "@vueuse/core";
import { useActor } from "@xstate/vue";
import { link } from "astro-typed-links/link";
import type { z } from "astro/zod";
import { actions } from "astro:actions";
import { DEV_PUZZLE_PAUSE_ENABLED } from "astro:env/client";
import lz_string from "lz-string";
import { computed, nextTick, onBeforeMount, ref, watch, type Ref } from "vue";
import {
  Actor,
  fromPromise,
  type ActorRef,
  type AnyStateMachine,
  type EventFromLogic,
  type InspectionEvent,
  type Snapshot,
  type SnapshotFrom,
} from "xstate";
import { format_time } from "~/lib/core/format";
import { call_action_as_beacon } from "~/lib/core/usecases/call_action_as_beacon";
import type { PuzzleProps, PuzzlePropsModule } from "../components/puzzle";
import type { AnyPuzzleModuleName } from "../modules/client";
import type {
  AnyPuzzleClientModule,
  PuzzleModuleExtraData,
} from "../modules/helpers";
import {
  LATEST_LIFECYCLE_STATE_VERSION,
  migrate_lifecycle_state,
  puzzle_lifecycle_machine,
} from "../puzzle_lifecycle_machine";
import type { PuzzleState, XStateEvent } from "../schemas";

type UnknownActorRef = ActorRef<Snapshot<unknown>, never>;

interface UseMachineReturn<TMachine extends AnyStateMachine> {
  snapshot: Ref<SnapshotFrom<TMachine>>;
  send: (event: EventFromLogic<TMachine>) => void;
  // eslint-disable-next-line @typescript-eslint/naming-convention
  actorRef: Actor<TMachine>;
}

const ONE_MINUTE_IN_MS = 60 * 1000;

export const use_puzzle = <
  TPuzzleModule extends AnyPuzzleClientModule,
  TGameMachine extends AnyStateMachine,
>({
  module,
  props,
  pausable: _pausable,
  create_game_machine,
  idle_timeout_ms = ONE_MINUTE_IN_MS,
  ...internal
}: {
  module: TPuzzleModule;
  props: PuzzleProps & {
    module: PuzzlePropsModule<TPuzzleModule>;
  };
  pausable: boolean;
  create_game_machine: (opts: {
    persist_game_state: () => (inspection_event: InspectionEvent) => void;
  }) => {
    machine: UseMachineReturn<TGameMachine>;
    get_end_game_props: (opts: {
      seconds: number;
    }) => z.input<TPuzzleModule["action_input_schema"]>;
  };
  idle_timeout_ms?: number;
}) => {
  const puzzle_id = module.save_state.get_id(
    module.name,
    props.module.extra_data
  );

  // In development, we disable pausing if the environment var is set to false.
  // In production, we always use the real value
  const pausable = import.meta.env.DEV
    ? DEV_PUZZLE_PAUSE_ENABLED
      ? _pausable
      : false
    : _pausable;

  // This is not properly typed on purpose so that TypeScript fails if we let the flag enabled by mistake
  const force_empty =
    "__force_empty" in internal && internal.__force_empty === true;

  // Merge events from server and local storage if needed
  const { storage_key, state } = resolve_state({
    edition: props.edition,
    puzzle_id,
    initial_state: props.initial_state,
    game: module.game,
    force_empty,
    input: props.module.data,
  });

  const is_already_ended = state.lifecycle.events.some((e) => e.type === "end");

  const { persist_machine_state, start_saving } = use_puzzle_state_saver({
    state,
    force_empty,
  });

  const error = ref<string>();

  const machine = useActor(
    puzzle_lifecycle_machine.provide({
      actors: {
        handleEndGame: fromPromise(async ({ input }) => {
          if (is_already_ended) {
            return;
          }
          try {
            await nextTick();
            await actions.puzzles[
              module.name as AnyPuzzleModuleName
            ].save_score(
              get_end_game_props({
                seconds: input.seconds,
              })
            );
          } catch (err) {
            error.value =
              err instanceof Error ? err.message : "An unknown error occured";
            // eslint-disable-next-line no-console
            console.error(err);
          }
        }),
      },
    }),
    {
      inspect: persist_machine_state("lifecycle"),
      input: { pausable },
    }
  );

  const { machine: game_machine, get_end_game_props } = create_game_machine({
    persist_game_state: () => persist_machine_state("game"),
  });

  start_saving({
    module,
    extra_data: props.module.extra_data,
    edition: props.edition,
    get_lifecycle_actor_ref: () => machine.actorRef,
    get_game_actor_ref: () => game_machine.actorRef,
    storage_key,
  });

  const { idle } = useIdle(idle_timeout_ms);
  const focused = useWindowFocus();

  const time = computed(() =>
    format_time(machine.snapshot.value.context.timer)
  );

  watch(idle, (idle) => {
    if (machine.snapshot.value.can({ type: "onIdle" }) && idle) {
      machine.send({ type: "onIdle" });
    }
  });
  watch(focused, (focused) => {
    if (machine.snapshot.value.can({ type: "onIdle" }) && !focused) {
      machine.send({ type: "onIdle" });
    }
  });
  use_first_time_play({
    puzzle_id: props.module.name,
    condition: () => machine.snapshot.value.matches({ running: "playing" }),
    show_help: () => machine.send({ type: "showHelp" }),
  });
  use_disclaimer({
    puzzle_id: props.module.name,
    condition: () => machine.snapshot.value.matches({ running: "playing" }),
    show_disclaimer: () => machine.send({ type: "showDisclaimer" }),
    disclaimer: props.module.metadata.disclaimer,
  });

  const search_params = new URLSearchParams(window.location.search);
  const back_link =
    search_params.get("back_url") ??
    link("/editions/[id]/", { params: { id: props.edition } });

  return {
    game_machine,
    edition: props.edition,
    pausable,
    metadata: props.module.metadata,
    machine,
    back_link,
    time,
    seconds: computed(() => machine.snapshot.value.context.timer),
    paywall: props.paywall,
    error,
  };
};

const use_first_time_play = ({
  puzzle_id,
  condition,
  show_help,
}: {
  puzzle_id: string;
  condition: () => boolean;
  show_help: () => void;
}) => {
  const first_time = useStorage(`${puzzle_id}:first-time`, true);
  watch(
    condition,
    (value) => {
      if (!value || !first_time.value) {
        return;
      }
      first_time.value = false;
      show_help();
    },
    {
      once: true,
    }
  );
};

const use_disclaimer = ({
  puzzle_id,
  condition,
  show_disclaimer,
  disclaimer,
}: {
  puzzle_id: string;
  condition: () => boolean;
  show_disclaimer: () => void;
  disclaimer: PuzzlePropsModule<never>["metadata"]["disclaimer"];
}) => {
  const disclaimer_state = useStorage<number | null>(
    `${puzzle_id}:disclaimer`,
    null,
    undefined,
    {
      // The value defaults to null so the serialized can't be automatically inferred
      serializer: StorageSerializers.number,
    }
  );
  watch(
    condition,
    (value) => {
      if (
        // Don't trigger if we don't want to show the disclaimer
        !disclaimer.show ||
        !value ||
        // Don't trigger if the version didn't change
        disclaimer.version === disclaimer_state.value
      ) {
        return;
      }
      disclaimer_state.value = disclaimer.version;
      show_disclaimer();
    },
    {
      once: true,
    }
  );
};

const use_puzzle_state_saver = ({
  state,
  force_empty,
}: {
  state: PuzzleState;
  force_empty: boolean;
}) => {
  const pending_state = ref<PuzzleState>({
    lifecycle: {
      version: state.lifecycle.version,
      events: [],
    },
    game: {
      version: state.game.version,
      events: [],
    },
  });

  const initialized = ref({
    lifecycle: false,
    game: false,
  });

  const persist_machine_state =
    (type: keyof PuzzleState) =>
    (inspectionEvent: InspectionEvent): void => {
      // Avoid infinite loop
      if (!initialized.value[type]) {
        return;
      }

      if (
        inspectionEvent.type === "@xstate.event" &&
        inspectionEvent.event.type !== "xstate.init"
      ) {
        pending_state.value[type].events.push(inspectionEvent.event);
      }
    };

  const start_saving = <TPuzzleModule extends AnyPuzzleClientModule>({
    module,
    extra_data,
    edition,
    get_lifecycle_actor_ref,
    get_game_actor_ref,
    storage_key,
  }: {
    module: TPuzzleModule;
    extra_data: PuzzleModuleExtraData<TPuzzleModule>;
    edition: string;
    get_lifecycle_actor_ref: () => UnknownActorRef;
    get_game_actor_ref: () => UnknownActorRef;
    storage_key: string;
  }) => {
    onBeforeMount(() => {
      // Replay lifecycle events
      const lifecycle_actor_ref = get_lifecycle_actor_ref();
      for (const event of state.lifecycle.events) {
        lifecycle_actor_ref.send(event as never);
      }
      initialized.value.lifecycle = true;

      // Replay game events
      const game_actor_ref = get_game_actor_ref();
      for (const event of state.game.events) {
        game_actor_ref.send(structuredClone(event) as never);
      }
      initialized.value.game = true;

      // Start the game
      if (!state.lifecycle.events.some((e) => e.type === "load")) {
        lifecycle_actor_ref.send({ type: "load" } as never);
      }
    });

    const save_state = () => {
      if (force_empty) {
        return;
      }
      if (
        pending_state.value.lifecycle.events.length === 0 &&
        pending_state.value.game.events.length === 0
      ) {
        return;
      }
      const data = lz_string.compressToUTF16(
        JSON.stringify({
          lifecycle: {
            version: state.lifecycle.version,
            events: [
              ...state.lifecycle.events,
              ...pending_state.value.lifecycle.events,
            ],
          },
          game: {
            version: state.game.version,
            events: [...state.game.events, ...pending_state.value.game.events],
          },
        } satisfies PuzzleState)
      );
      localStorage.setItem(storage_key, data);

      call_action_as_beacon(
        actions.puzzles[module.name as AnyPuzzleModuleName].save_state,
        {
          data: extra_data,
          edition,
          state: data,
        }
      );
    };

    if ("onvisibilitychange" in document) {
      useEventListener(document, "visibilitychange", () => {
        if (document.visibilityState !== "hidden") {
          return;
        }
        save_state();
      });
    } else {
      useEventListener(document, "pagehide", () => {
        save_state();
      });
    }
  };

  return {
    persist_machine_state,
    start_saving,
  };
};

const resolve_state = ({
  edition,
  puzzle_id,
  initial_state: server_state,
  game,
  force_empty,
  input,
}: {
  puzzle_id: string;
  edition: string;
  initial_state: PuzzleState;
  game: AnyPuzzleClientModule["game"];
  force_empty: boolean;
  input: unknown;
}): { storage_key: string; state: PuzzleState } => {
  const storage_key = `puzzle-state-${edition}-${puzzle_id}`;

  const empty_state = {
    lifecycle: {
      version: LATEST_LIFECYCLE_STATE_VERSION,
      events: [],
    },
    game: {
      version: game.version,
      events: [],
    },
  };

  if (force_empty) {
    return {
      storage_key,
      state: empty_state,
    };
  }

  const client_state: PuzzleState = (() => {
    const raw = localStorage.getItem(storage_key);

    if (!raw) {
      return empty_state;
    }

    localStorage.removeItem(storage_key);

    try {
      // Legacy format, assume it's using the latest versions
      const events: Array<{
        type: keyof PuzzleState;
        event: XStateEvent;
      }> = JSON.parse(raw);
      return {
        lifecycle: {
          version: LATEST_LIFECYCLE_STATE_VERSION,
          events: events
            .filter((e) => e.type === "lifecycle")
            .map((e) => e.event),
        },
        game: {
          version: game.version,
          events: events.filter((e) => e.type === "game").map((e) => e.event),
        },
      };
      // Uncomment to force the other path. Requires commenting stuff above
      // throw "temp";
    } catch {
      try {
        // New format
        const data: PuzzleState = JSON.parse(
          lz_string.decompressFromUTF16(raw)
        );
        // Uncomment to override data to debug
        // const data: PuzzleState = {
        //   lifecycle: {
        //     version: LATEST_LIFECYCLE_STATE_VERSION,
        //     events: [],
        //   },
        //   game: {
        //     events: [],
        //     version: 0
        //   }
        // };
        return {
          lifecycle: migrate_lifecycle_state(data.lifecycle),
          game: game.migrate(data.game, input),
        };
      } catch {
        // Something's wrong
        return empty_state;
      }
    }
  })();

  const get_length = (state: PuzzleState) =>
    // Defensive data access in case the data is not right for some reason
    (state.lifecycle?.events.length ?? 0) + (state.game?.events.length ?? 0);

  const state: PuzzleState = (() => {
    // Uncomment to override with client side to debug
    // return client_state;

    // No server not client data, default to empty
    if (get_length(server_state) === 0 && get_length(client_state) === 0) {
      return empty_state;
    }
    // Server data only, use it
    if (get_length(server_state) > 0 && get_length(client_state) === 0) {
      return server_state;
    }
    // Client data only, use it
    if (get_length(server_state) === 0 && get_length(client_state) > 0) {
      return client_state;
    }
    // Server and client data, that's more complicated
    // Same length, maybe not same data
    if (get_length(server_state) === get_length(client_state)) {
      return server_state;
    }
    // More data on server
    if (get_length(server_state) > get_length(client_state)) {
      return server_state;
    }
    // More data on client
    return client_state;
  })();

  return {
    storage_key,
    state,
  };
};
