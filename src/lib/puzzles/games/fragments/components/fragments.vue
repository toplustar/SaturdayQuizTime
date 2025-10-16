<script setup lang="ts">
import { useActor } from "@xstate/vue";
import { computed, onMounted, ref, watch } from "vue";
import {
  Puzzle,
  type PuzzleProps,
  type PuzzlePropsModule,
} from "~/lib/puzzles/components/puzzle";
import { use_shortcuts } from "~/lib/puzzles/composables/use_shortcuts";
import { fire_confetti } from "~/lib/puzzles/confetti";
import { duration_to_text } from "~/lib/puzzles/utils/duration_to_text";
import { format_share_text } from "~/lib/puzzles/utils/format_share_text";
import BackspaceIcon from "~icons/sqt/backspace";
import { use_puzzle } from "../../../composables/use_puzzle";
import { fragments_machine } from "../machine";
import { fragments_client_module } from "../modules/client";
import type { Entry } from "../types";
import EnteredGuess from "./entered_guess.vue";
import Tile from "./tile.vue";

const props = defineProps<
  PuzzleProps & {
    module: PuzzlePropsModule<typeof fragments_client_module>;
  }
>();

const puzzle = use_puzzle({
  module: fragments_client_module,
  props,
  pausable: true,
  create_game_machine: ({ persist_game_state }) => {
    const machine = useActor(fragments_machine, {
      inspect: persist_game_state(),
      input: { fragments: props.module.data },
    });

    return {
      machine,
      get_end_game_props: ({ seconds }) => ({
        edition: props.edition,
        seconds,
        hints_taken: machine.snapshot.value.context.hints_taken,
      }),
    };
  },
});

const { snapshot, send } = puzzle.game_machine;

const delayed_found_entries = ref<Array<Entry>>([]);
const disable_cancel_button_after_correct_guess = ref(false);
const found_entries_delay = ref(0);

// Watch for changes in foundEntries
watch(
  () => snapshot.value.context.found_entries,
  (newFoundEntries) => {
    setTimeout(() => {
      delayed_found_entries.value = newFoundEntries;
      //delayedFoundEntries.value = newFoundEntries;
    }, found_entries_delay.value);
    disable_cancel_button_after_correct_guess.value = true;
    setTimeout(() => {
      disable_cancel_button_after_correct_guess.value = false;
    }, 2000);
  },
  { immediate: true } // Trigger watcher immediately
);

const end_panel_title = computed(
  () =>
    `You put the pieces back together in ${duration_to_text(puzzle.seconds.value)}`
);
// Set the mounted flag to true after the component is mounted
onMounted(() => {
  //set timeout then change delay
  setTimeout(() => {
    found_entries_delay.value = 1200;
  }, 1000);
});

const grid_ref = ref<HTMLDivElement | null>(null);

use_shortcuts(
  {
    Delete: () => {
      if (
        !snapshot.value.context.ended &&
        snapshot.value.can({ type: "clear" }) &&
        !disable_cancel_button_after_correct_guess.value
      ) {
        send({ type: "clear" });
      }
    },
    Backspace: () => {
      if (
        !snapshot.value.context.ended &&
        snapshot.value.can({ type: "backspace" }) &&
        !disable_cancel_button_after_correct_guess.value
      ) {
        send({ type: "backspace" });
      }
    },
    s: () => {
      if (!snapshot.value.context.ended) {
        send({ type: "shuffle" });
      }
    },
    h: () => {
      if (
        snapshot.value.can({ type: "show_hint" }) &&
        !snapshot.value.context.ended
      ) {
        send({ type: "show_hint" });
      }
    },
  },
  {
    container: grid_ref,
  }
);
</script>

<template>
  <Puzzle
    v-bind="{ puzzle }"
    content_class="h-full max-h-full overflow-y-scroll"
  >
    <template #help>
      <slot name="help" />
    </template>
    <template #disclaimer>
      <slot name="disclaimer" />
    </template>
    <template #meta>
      <Puzzle.EndPanel
        :title="end_panel_title"
        :message="module.ui.won"
        :share_text="
          format_share_text(
            {
              edition,
              metadata: module.metadata,
              hints: snapshot.context.hints_taken,
            },
            ['⏱️', puzzle.time.value]
          )
        "
      >
      </Puzzle.EndPanel>

      <Puzzle.Header> </Puzzle.Header>
    </template>

    <template #content>
      <div
        class="flex-1 py-4 px-2 flex flex-col max-w-lg w-full mx-auto justify-start items-center md-mb-dn:py-2"
      >
        <h2
          class="font-heading text-center text-xl text-balance leading-[0.8] md-mb-dn:text-lg"
        >
          {{ module.data.theme }}
        </h2>
        <div ref="grid_ref" class="w-full grid grid-cols-5 gap-[3px] mt-4">
          <Tile
            v-for="tile in snapshot.context.tiles"
            :key="tile.key"
            :tile
            :tiles="snapshot.context.tiles"
            @select="
              (key) => {
                send({
                  type: 'toggle_select',
                  key,
                });
              }
            "
          />
        </div>
        <h3 class="font-subheading text-center text-sm mt-5 md-mb-dn:mt-2.5">
          {{ delayed_found_entries.length }} out of
          {{ snapshot.context.entries.length }} answers found
        </h3>
        <TransitionGroup
          name="list"
          tag="ul"
          class="mt-5 pb-5 flex items-center justify-center gap-1 w-full flex-wrap md-mb-dn:mt-2.5"
        >
          <li
            v-for="(entry, i) in delayed_found_entries"
            :key="i"
            class="font-subheading uppercase md-mb-dn:text-sm text-base bg-foreground text-background p-1 px-2 rounded-full"
          >
            <span class="inline-block translate-y-px">{{ entry.label }}</span>
          </li>
        </TransitionGroup>
      </div>
    </template>

    <template #footer>
      <div
        class="sticky bottom-0 bg-background-alt pt-4 pb-safe-offset-4 px-4 rounded-t-[1.5rem] z-10 max-w-lg w-full mx-auto md-mb-dn:pt-2"
      >
        <EnteredGuess
          :entered_guess="snapshot.context.entered_guess"
          @clear="
            () => {
              send({
                type: 'clear',
                notify_end: () => {
                  fire_confetti();
                  puzzle.machine.send({ type: 'end' });
                },
              });
            }
          "
        />
        <div class="flex items-center justify-between relative gap-2">
          <button
            :disabled="snapshot.context.ended"
            class="button button-primary-outline grow w-1/3 md-mb-dn:max-h-[44px]"
            @click="send({ type: 'shuffle' })"
          >
            Shuffle
          </button>
          <button
            :disabled="
              !snapshot.can({ type: 'show_hint' }) || snapshot.context.ended
            "
            class="button button-primary-outline grow w-1/3 md-mb-dn:max-h-[44px]"
            @click="send({ type: 'show_hint' })"
          >
            Hint
          </button>
          <button
            :disabled="
              !snapshot.can({ type: 'clear' }) ||
              disable_cancel_button_after_correct_guess ||
              snapshot.context.ended
            "
            class="button button-primary-outline grow w-1/3 min-h-[44px] md-mb-dn:max-h-[44px]"
            @click="send({ type: 'clear' })"
          >
            Clear
          </button>
          <button
            :disabled="
              !snapshot.can({ type: 'backspace' }) ||
              disable_cancel_button_after_correct_guess ||
              snapshot.context.ended
            "
            class="button button-icon button-primary-outline h-[44px] w-[44px] aspect-square"
            @click="send({ type: 'backspace' })"
          >
            <BackspaceIcon />
            <span class="sr-only">Remove last tile</span>
          </button>
        </div>
      </div>
    </template>
  </Puzzle>
</template>

<style>
.list-move,
.list-enter-active,
.list-leave-active {
  transition: all 0.2s ease-in-out;
}

.list-enter-from {
  opacity: 0;
  transform: scale(0);
}

.list-enter-to {
  animation: pulse-in 0.4s ease-out forwards;
}

.list-leave-to {
  opacity: 0;
  transform: scale(0);
}

@keyframes pulse-in {
  0% {
    opacity: 0;
    transform: scale(0);
  }
  60% {
    opacity: 1;
    transform: scale(1.2); /* Slightly larger than normal */
  }
  100% {
    opacity: 1;
    transform: scale(1); /* Back to normal size */
  }
}
</style>
