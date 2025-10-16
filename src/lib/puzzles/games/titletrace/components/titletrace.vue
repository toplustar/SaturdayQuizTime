<script setup lang="ts">
import { useActor } from "@xstate/vue";
import { computed, ref, watch } from "vue";
import {
  Puzzle,
  type PuzzleProps,
  type PuzzlePropsModule,
} from "~/lib/puzzles/components/puzzle";
import { use_puzzle } from "~/lib/puzzles/composables/use_puzzle";
import { use_shortcuts } from "~/lib/puzzles/composables/use_shortcuts";
import { fire_confetti } from "~/lib/puzzles/confetti";
import { ALPHABET } from "~/lib/puzzles/games/crossword/constants";
import { format_share_text } from "~/lib/puzzles/utils/format_share_text";
import Chevron from "~icons/sqt/chevron";
import { titletrace_machine } from "../machine";
import { titletrace_client_module } from "../modules/client";
import type { Cell } from "../types";
import ClueTile from "./clue_tile.vue";
import Keyboard from "./keyboard.vue";
import SolutionTile from "./solution_tile.vue";

const props = defineProps<
  PuzzleProps & {
    module: PuzzlePropsModule<typeof titletrace_client_module>;
  }
>();

const puzzle = use_puzzle({
  module: titletrace_client_module,
  props,
  pausable: false,
  create_game_machine: ({ persist_game_state }) => {
    const machine = useActor(titletrace_machine, {
      inspect: persist_game_state(),
      input: {
        solution: props.module.data.solution,
        clues: props.module.data.clues,
      },
    });

    return {
      machine,
      get_end_game_props: () => ({
        edition: props.edition,
        clues_revealed: machine.snapshot.value.context.clues_revealed,
        solved: machine.snapshot.value.context.is_solved,
        letters_revealed: machine.snapshot.value.context.letters_revealed,
      }),
    };
  },
});

const { snapshot, send } = puzzle.game_machine;

const cells = computed(() => snapshot.value.context.cells);
const clues_data = computed(() => snapshot.value.context.clues);

//I need a computed property that gets the longest word in the solution and returns the length of the word
const longest_word_length = computed(() => {
  return Math.max(...cells.value.map((word: Array<Cell>) => word.length));
});

// Add computed property for number of words
const number_of_words = computed(() => cells.value.length);
// Add computed property for total number of letters
const total_letters = computed(() =>
  cells.value.reduce((sum, word) => sum + word.length, 0)
);

// Add computed property to get global letter indices
const global_letter_indices = computed(() => {
  const indices: Array<Array<number>> = [];
  let global_index = 0;
  const solved = snapshot.value.context.is_solved;

  cells.value.forEach((word, wordIndex) => {
    indices[wordIndex] = [];
    word.forEach((cell, letterIndex) => {
      if (solved) {
        // After solving: only assign index to tiles that were not revealed before solving
        indices[wordIndex][letterIndex] = !cell.revealed_before_solve
          ? global_index++
          : -1;
      } else {
        // Before solving: all indices are -1
        indices[wordIndex][letterIndex] = -1;
      }
    });
  });

  return indices;
});

const current_clue_index = computed(
  () => snapshot.value.context.current_clue_index
);

const can_reveal_clue = computed(
  () => current_clue_index.value < clues_data.value.length - 1
);

const shake_tiles = ref(false);
// Add watcher for incorrect guess
watch(
  () => snapshot.value.context.has_made_incorrect_guess,
  (has_made_incorrect_guess) => {
    if (has_made_incorrect_guess) {
      // Add shake class to the element that already has it
      shake_tiles.value = true;

      // Reset the flag after 1 second
      setTimeout(() => {
        send({ type: "reset_incorrect_guess" });
        shake_tiles.value = false;
      }, 1000);
    }
  }
);

//watch is_solved and if true, send end event

const total_animation_time = computed(() => {
  // Only count cells that were not revealed before solving
  let total_cells = 0;
  cells.value.forEach((word) => {
    word.forEach((cell) => {
      if (!cell.revealed_before_solve) {
        total_cells++;
      }
    });
  });
  // First item has no delay, so subtract 1 from total cells
  // Each subsequent item has 100ms delay
  return (total_cells > 0 ? (total_cells - 1) * 100 : 0) + 300;
});

watch(
  () => snapshot.value.context.is_solved,
  (is_solved) => {
    if (is_solved) {
      // Wait for total animation time before sending end event
      setTimeout(() => {
        puzzle.machine.send({ type: "end" });
        fire_confetti();
      }, total_animation_time.value);
    }
  }
);

const reveal_clue = () => {
  send({ type: "reveal_clue" });
};

const reset = () => {
  send({ type: "reset" });
};

const set_cell_value = (letter: string) => {
  send({ type: "set_cell_value", letter });
};

const select_cell = (word_index: number, letter_index: number) => {
  send({ type: "select_cell", word_index, letter_index });
  send({ type: "set_input_mode", input_mode: true });
};

const clear_cell = () => {
  send({ type: "clear_cell" });
};

const check_solution = () => {
  if (snapshot.value.can({ type: "check_solution" })) {
    send({ type: "check_solution" });
  }
};

const set_input_mode = (input_mode: boolean) => {
  send({ type: "set_input_mode", input_mode });
};

// Add keyboard shortcuts for input mode
use_shortcuts({
  ...Object.fromEntries(
    ALPHABET.map((key) => [key, () => set_cell_value(key)])
  ),
  Backspace: () => clear_cell(),
  Delete: () => clear_cell(),
  Enter: () => check_solution(),
});

const end_message = computed(() => {
  const clues = snapshot.value.context.clues_revealed;
  if (snapshot.value.context.is_solved) {
    if (clues === 1) return props.module.ui.one_clue_revealed;
    if (clues === 2) return props.module.ui.two_clues_revealed;
    if (clues === 3) return props.module.ui.three_clues_revealed;
    if (clues === 4) return props.module.ui.four_clues_revealed;
    if (clues >= 5) return props.module.ui.five_clues_revealed;
    return props.module.ui.five_clues_revealed || props.module.ui.gave_up;
  }
  return props.module.ui.gave_up;
});

// Add computed property for reveal letter eligibility and count
const can_reveal_letter = computed(() => {
  return (
    clues_data.value.every((clue) => clue.revealed) &&
    !snapshot.value.context.is_solved
  );
});
const reveal_letter = () => {
  send({
    type: "reveal_letter",
    notify_end: () => puzzle.machine.send({ type: "end" }),
  });
};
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
        :title="module.data.solution"
        :message="end_message"
        :share_text="
          format_share_text({
            edition,
            metadata: module.metadata,
            hints: false,
            description:
              '\nSolved in ' +
              snapshot.context.clues_revealed +
              (snapshot.context.clues_revealed === 1 ? ' clue' : ' clues') +
              (snapshot.context.letters_revealed > 0
                ? ' and ' +
                  snapshot.context.letters_revealed +
                  (snapshot.context.letters_revealed === 1
                    ? ' letter'
                    : ' letters')
                : ''),
          })
        "
      >
        <div class="text-sm font-subheading text-center italic">
          {{ module.data.first_sentence }}…
          <a :href="module.data.article_url" target="_blank" class="underline"
            >Read more</a
          >
        </div>
        <div
          class="text-sm text-balance text-center bg-theme-yellow text-utility-black font-subheading p-1 rounded-md inline-block mx-auto"
        >
          This game is currently in beta. To give feedback or report bugs,
          <a class="underline" href="/contact"> get in touch </a>.
        </div>
      </Puzzle.EndPanel>

      <Puzzle.Header>
        <template #right>
          <Transition
            enter-from-class="opacity-0"
            enter-active-class="transition-opacity duration-150 ease-in-out"
            enter-to-class="opacity-100"
          >
            <button
              v-if="
                snapshot.can({ type: 'giveup' }) && !snapshot.context.is_solved
              "
              class="button button-primary text-sm px-2 py-1"
              @click="
                send({
                  type: 'giveup',
                  notify_end: () => puzzle.machine.send({ type: 'end' }),
                })
              "
            >
              Give up
            </button>
          </Transition>
        </template>
      </Puzzle.Header>
    </template>

    <template #content>
      <div
        class="flex-1 p-4 flex flex-col max-w-2xl w-full mx-auto justify-start items-center md-mb-dn:py-2"
      >
        <div
          class="lg:col-span-2 flex flex-wrap justify-center gap-y-2 gap-x-5 pt-2 pb-4 border-b-2 border-foreground w-full"
        >
          <div
            v-for="(word, wordIndex) in cells"
            :key="wordIndex"
            class="inline-flex justify-center gap-[3px]"
            :class="{ shake: shake_tiles }"
            :style="{
              '--longest-word-length': longest_word_length,
              '--word-length': word.length,
            }"
          >
            <SolutionTile
              v-for="(tile, tileIndex) in word"
              :key="`${wordIndex}-${tileIndex}`"
              :word_index="wordIndex"
              :letter_index="tileIndex"
              :letter="tile.letter"
              :revealed="tile.revealed"
              :input="tile.input"
              :selected_cell="snapshot.context.selected_cell"
              :global_letter_index="global_letter_indices[wordIndex][tileIndex]"
              :is_solved="snapshot.context.is_solved"
              :longest_word_length
              :number_of_words
              :total_letters
              @select_cell="select_cell"
            />
          </div>
        </div>

        <div class="w-full mt-4">
          <ul class="flex flex-col gap-2 md-mb:gap-1 max-w-sm mx-auto">
            <ClueTile
              v-for="(clue, index) in clues_data"
              :key="index"
              :clue
              :index
            />
          </ul>
          <div class="py-4 text-balance text-sm text-center">
            All five clues are common keywords in a Wikipedia article.<br />Guess
            the title of the article in as few clues as possible.
          </div>
        </div>

        <div class="hidden lg:grid grid-cols-3 gap-2 mt-5">
          <button
            :disabled="!can_reveal_clue"
            class="button button-primary-outline grow"
            @click="reveal_clue"
          >
            Reveal Clue
          </button>
          <button
            :disabled="
              !can_reveal_letter ||
              snapshot.context.letters_to_reveal.length === 0
            "
            class="button button-primary-outline grow"
            @click="reveal_letter"
          >
            Reveal Letter
          </button>
          <button
            :disabled="!snapshot.can({ type: 'check_solution' })"
            :aria-disabled="!snapshot.can({ type: 'check_solution' })"
            class="button button-primary dark:button-primary flex items-center justify-center gap-2"
            @click="
              () =>
                send({
                  type: 'check_solution',
                })
            "
          >
            <span>Check </span>
          </button>
        </div>
      </div>
    </template>

    <template #footer>
      <div
        class="lg:hidden sticky bottom-0 bg-background-alt pt-4 pb-safe-offset-4 px-4 rounded-t-[1.5rem] z-10 max-w-lg w-full mx-auto md-mb-dn:pt-2"
      >
        <div class="flex flex-col gap-2">
          <button
            :disabled="snapshot.context.is_solved"
            :aria-disabled="snapshot.context.is_solved"
            class="button button-primary grow"
            @click="set_input_mode(true)"
          >
            Submit Article Title
          </button>
          <div class="grid grid-cols-2 gap-2">
            <button
              :disabled="!can_reveal_clue"
              class="button button-primary-outline grow"
              @click="reveal_clue"
            >
              Reveal Clue
            </button>

            <button
              :disabled="
                !can_reveal_letter ||
                snapshot.context.letters_to_reveal.length === 0
              "
              class="button button-primary-outline grow"
              @click="reveal_letter"
            >
              Reveal Letter
            </button>
          </div>
        </div>
      </div>
      <div
        class="lg:hidden fixed bottom-0 left-0 right-0 z-10 bg-foreground dark:bg-background rounded-t-2xl transition-transform duration-300 max-w-lg mx-auto"
        :class="{ 'translate-y-full': !snapshot.context.input_mode }"
      >
        <div class="py-2 px-4 grid grid-cols-2 gap-2">
          <button
            class="button button-primary-outline-inverted dark:button-primary-outline flex items-center justify-center gap-2"
            @click="set_input_mode(false)"
          >
            <Chevron />
            <span>Hide keyboard</span>
          </button>
          <button
            :disabled="!snapshot.can({ type: 'check_solution' })"
            :aria-disabled="!snapshot.can({ type: 'check_solution' })"
            class="button button-primary-inverted dark:button-primary flex items-center justify-center gap-2"
            @click="
              () =>
                send({
                  type: 'check_solution',
                })
            "
          >
            <span>Check it</span>
          </button>
        </div>
        <Keyboard
          :can_reset="snapshot.can({ type: 'reset' })"
          @letter_click="(letter) => set_cell_value(letter)"
          @backspace="clear_cell"
          @reset="reset"
        />
      </div>
    </template>
  </Puzzle>
</template>

<style>
.shake {
  animation: shake 1s ease-in-out infinite;
  transform: translate3d(0, 0, 0);
  backface-visibility: hidden;
}
@keyframes shake {
  10%,
  90% {
    transform: translate3d(-1px, 0, 0);
  }

  20%,
  80% {
    transform: translate3d(2px, 0, 0);
  }

  30%,
  50%,
  70% {
    transform: translate3d(-4px, 0, 0);
  }

  40%,
  60% {
    transform: translate3d(4px, 0, 0);
  }
}
</style>
