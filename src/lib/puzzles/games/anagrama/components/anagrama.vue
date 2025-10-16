<script setup lang="ts">
import { useActor } from "@xstate/vue";
import { computed } from "vue";
import {
  Puzzle,
  type PuzzleProps,
  type PuzzlePropsModule,
} from "~/lib/puzzles/components/puzzle";
import { format_share_text } from "~/lib/puzzles/utils/format_share_text";
import BackspaceIcon from "~icons/sqt/backspace";
import ResetIcon from "~icons/sqt/reset";
import SpaceBarIcon from "~icons/sqt/spacebar";
import { use_puzzle } from "../../../composables/use_puzzle";
import { fire_confetti } from "../../../confetti";
import { anagrama_machine } from "../machine";
import { anagrama_client_module } from "../modules/client";
import Letter from "./letter.vue";

const props = defineProps<
  PuzzleProps & {
    module: PuzzlePropsModule<typeof anagrama_client_module>;
  }
>();

const puzzle = use_puzzle({
  module: anagrama_client_module,
  props,
  pausable: true,
  create_game_machine: ({ persist_game_state }) => {
    const machine = useActor(anagrama_machine, {
      inspect: persist_game_state(),
      input: {
        anagram: props.module.data.anagram,
        solution: props.module.data.solution,
      },
    });

    return {
      machine,
      get_end_game_props: ({ seconds }) => ({
        edition: props.edition,
        seconds,
        hints_taken: machine.snapshot.value.context.has_checked,
      }),
    };
  },
});

const { snapshot, send } = puzzle.game_machine;

const words = computed(() => props.module.data.anagram.split(" "));

const letter_index = (i: number, j: number) =>
  words.value.slice(0, i).join("").length + j;

interface LetterType {
  content: string;
  valid?: boolean;
}
const entered_characters_by_words = computed(() => {
  const words: Array<Array<LetterType>> = [];
  let word: Array<LetterType> = [];

  snapshot.value.context.guess.forEach(
    (item: { content: string; valid?: boolean }) => {
      if (item.content === " ") {
        word.push(item);
        words.push(word);
        word = [];
      } else {
        word.push(item);
      }
    }
  );
  if (word.length > 0) {
    words.push(word);
  }
  return words;
});

const longest_string_length = computed(
  () =>
    props.module.data.anagram
      .split(" ")
      .reduce((a, b) => (a.length > b.length ? a : b)).length
);

const totla_gutter_size = computed(
  () => (longest_string_length.value - 1) * 0.25
);

const letter_tile_font_size = computed(() => {
  switch (longest_string_length.value) {
    case 4:
    case 5:
      return "text-3xl";
    case 10:
    case 11:
    case 12:
      return "text-lg";
    default:
      return "text-2xl";
  }
});
</script>

<template>
  <Puzzle
    v-bind="{ puzzle }"
    :style="{
      '--grid-columns': longest_string_length,
      '--total-gutter-size': `${totla_gutter_size}rem`,
    }"
    class="[--total-column-area:calc(100%-var(--total-gutter-size))] [--base-column-width:calc(var(--total-column-area)/var(--grid-columns))] [--column-width:min(2.5rem,var(--base-column-width))]"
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
        :share_text="
          format_share_text(
            {
              edition,
              metadata: module.metadata,
              hints: snapshot.context.has_checked,
            },
            ['⏱️', puzzle.time.value]
          )
        "
        :message="module.ui.won"
        :stats="[{ label: 'Time', value: puzzle.time.value }]"
      >
      </Puzzle.EndPanel>

      <Puzzle.Header />
    </template>

    <template #content>
      <div class="flex-1 py-4 px-2 flex flex-col max-w-lg w-full mx-auto">
        <div class="mb-10 flex-1 flex items-center justify-center">
          <div
            v-if="snapshot.context.guess.length > 0"
            class="flex flex-wrap justify-center items-center gap-0.5"
          >
            <span
              v-for="(word, index) in entered_characters_by_words"
              :key="index"
              class="flex flex-wrap items-center justify-center gap-0.5"
            >
              <Letter
                v-for="({ content, valid }, i) of word"
                :key="i"
                :valid
                as="div"
                size="sm"
              >
                {{ content }}
              </Letter>
            </span>
          </div>
          <div v-else class="text-center font-subheading">
            Tap on the letters to solve the anagram!
          </div>
        </div>
      </div>
    </template>

    <template #footer>
      <div
        class="sticky bottom-0 bg-background-alt pt-4 pb-safe-offset-4 px-4 rounded-t-[1.5rem] z-10 max-w-lg w-full mx-auto"
      >
        <div class="flex flex-col mt-auto">
          <div class="text-center mb-6 font-heading text-xl">
            {{ module.data.category }}
          </div>

          <div class="flex justify-center items-center">
            <div class="grid grid-cols-1 gap-1 w-full">
              <div
                v-for="(word, i) of words"
                :key="i"
                class="flex gap-1 justify-center"
              >
                <div
                  v-for="(letter, j) of word"
                  :key="j"
                  class="w-[var(--column-width)] shrink-0"
                >
                  <Letter
                    :letter_tile_font_size
                    :disabled="
                      !snapshot.can({
                        type: 'addLetter',
                        index: letter_index(i, j),
                      })
                    "
                    @click="
                      send({
                        type: 'addLetter',
                        index: letter_index(i, j),
                        notify_end: () => {
                          puzzle.machine.send({ type: 'end' });
                          fire_confetti();
                        },
                      })
                    "
                  >
                    {{ letter }}
                  </Letter>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div
          class="flex items-center justify-between relative gap-2 mt-10 pb-2"
        >
          <button
            :disabled="!snapshot.can({ type: 'check' })"
            :aria-disabled="!snapshot.can({ type: 'check' })"
            class="button button-primary-outline h-10 w-[6rem]"
            @click="send({ type: 'check' })"
          >
            Check
          </button>
          <button
            :disabled="!snapshot.can({ type: 'addSpace' })"
            :aria-disabled="!snapshot.can({ type: 'addSpace' })"
            class="button button-primary-outline flex-1 h-10"
            @click="send({ type: 'addSpace' })"
          >
            <SpaceBarIcon />
            <span class="sr-only">Add space</span>
          </button>
          <button
            :disabled="!snapshot.can({ type: 'reset' })"
            :aria-disabled="!snapshot.can({ type: 'reset' })"
            class="button button-primary-outline rounded-full w-10 h-10 p-0"
            @click="send({ type: 'reset' })"
          >
            <ResetIcon />
            <span class="sr-only">Reset</span>
          </button>
          <button
            :disabled="!snapshot.can({ type: 'removeCharacter' })"
            :aria-disabled="!snapshot.can({ type: 'removeCharacter' })"
            class="button button-primary-outline px-0 rounded-full w-10 h-10"
            @click="send({ type: 'removeCharacter' })"
          >
            <BackspaceIcon />
            <span class="sr-only">Remove last character</span>
          </button>
        </div>
      </div>
    </template>
  </Puzzle>
</template>
