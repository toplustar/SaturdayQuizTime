<script setup lang="ts">
import { useActor } from "@xstate/vue";
import { computed } from "vue";
import { md_to_html } from "~/lib/core/markdown";
import {
  Puzzle,
  type PuzzleProps,
  type PuzzlePropsModule,
} from "~/lib/puzzles/components/puzzle";
import { format_share_text } from "~/lib/puzzles/utils/format_share_text";
import ArrowLeftIcon from "~icons/sqt/arrow_left";
import { ues_horizontal_swipe } from "../../../composables/use_horizontal_swipe";
import { use_puzzle } from "../../../composables/use_puzzle";
import { whoami_machine } from "../machines/whoami";
import { whoami_client_module } from "../modules/client";
import CluesIndicator from "./clues_indicator.vue";
import GuessForm from "./guess_form.vue";

const props = defineProps<
  PuzzleProps & {
    module: PuzzlePropsModule<typeof whoami_client_module>;
  }
>();

const puzzle = use_puzzle({
  module: whoami_client_module,
  props,
  pausable: false,
  create_game_machine: ({ persist_game_state }) => {
    const machine = useActor(whoami_machine, {
      inspect: persist_game_state(),
      input: {
        clues: props.module.data.clues,
        solutions: [
          props.module.data.solution,
          ...props.module.data.misspellings,
        ],
      },
    });

    return {
      machine,
      get_end_game_props: () => ({
        edition: props.edition,
        guesses: machine.snapshot.value.context.clues.map(({ answer }) =>
          answer.type === "answered"
            ? answer.valid
              ? "c"
              : "x"
            : answer.type === "skipped"
              ? "s"
              : "-"
        ),
      }),
    };
  },
});

const { snapshot, send } = puzzle.game_machine;

const current_clue = computed(
  () => snapshot.value.context.clues[snapshot.value.context.index]
);

const clue_container_ref = ues_horizontal_swipe({
  on_previous: () =>
    snapshot.value.can({ type: "showPreviousClue" }) &&
    send({ type: "showPreviousClue" }),
  on_next: () =>
    snapshot.value.can({ type: "showNextClue" }) &&
    send({ type: "showNextClue" }),
});

const share_text = computed(() => {
  const { clues } = snapshot.value.context;

  const score = clues
    .map((clue) => {
      switch (clue.answer.type) {
        case "skipped":
          return "⬛";
        case "pending":
          return "⬜";
        case "answered":
          return clue.answer.valid ? "🟩" : "🟥";
      }
    })
    .join("");

  return (
    format_share_text({
      edition: props.edition,
      metadata: props.module.metadata,
      description: `${clues.filter((c) => c.revealed).length}/${clues.length} clues`,
    }) + `\n${score}`
  );
});

const has_won = computed(() =>
  snapshot.value.context.clues.some(
    (clue) => clue.answer.type === "answered" && clue.answer.valid
  )
);
</script>

<template>
  <Puzzle v-bind="{ puzzle }">
    <template #help>
      <slot name="help" />
    </template>
    <template #disclaimer>
      <slot name="disclaimer" />
    </template>
    <template #meta>
      <Puzzle.EndPanel
        :title="`I am<br/>${module.data.solution}!`"
        :message="has_won ? module.ui.won : module.ui.lost"
        :share_text
      >
        <CluesIndicator :clues="snapshot.context.clues" end_panel />
      </Puzzle.EndPanel>

      <Puzzle.Header>
        <template #right>
          <Transition
            enter-from-class="opacity-0"
            enter-active-class="transition-opacity duration-150 ease-in-out"
            enter-to-class="opacity-100"
          >
            <button
              v-if="snapshot.can({ type: 'giveup' })"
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
      <div class="flex-1 py-4 px-2 flex flex-col">
        <div class="mb-2">
          <CluesIndicator :clues="snapshot.context.clues" />
        </div>
        <div
          ref="clue_container_ref"
          class="flex-1 flex items-center justify-center relative"
        >
          <Transition
            enter-from-class="opacity-0"
            enter-active-class="transition-opacity duration-150 ease-in-out"
            enter-to-class="opacity-100"
            leave-from-class="opacity-100"
            leave-active-class="transition-opacity duration-150 ease-in-out"
            leave-to-class="opacity-0"
          >
            <div
              :key="snapshot.context.index"
              class="absolute inset-0 flex items-center justify-center"
            >
              <p
                class="text-center text-xl sm-mb:text-lg lg:text-5xl leading-[1] text-balance select-none"
                v-html="md_to_html(current_clue.text)"
              ></p>
            </div>
          </Transition>
        </div>
      </div>
    </template>

    <template #footer>
      <div
        class="sticky bottom-0 bg-background-alt pt-4 pb-safe-offset-4 px-4 rounded-t-[1.5rem] flex flex-col sm:flex-row sm:items-center sm:justify-between z-10"
      >
        <GuessForm
          :check_guess="(guess) => snapshot.can({ type: 'checkGuess', guess })"
          @submit:guess="
            (guess) =>
              send({
                type: 'guess',
                guess,
                notify_end: () => puzzle.machine.send({ type: 'end' }),
              })
          "
        >
          <button
            class="button button-primary"
            :disabled="!snapshot.can({ type: 'guess', guess: '' })"
            :aria-disabled="!snapshot.can({ type: 'guess', guess: '' })"
          >
            Take a guess
          </button>
        </GuessForm>
        <div
          class="grid grid-cols-2 sm:flex items-center justify-between gap-x-1.5 mt-2 sm:mt-0"
        >
          <button
            class="button button-primary-outline flex items-center justify-center gap-2"
            :disabled="!snapshot.can({ type: 'showPreviousClue' })"
            :aria-disabled="!snapshot.can({ type: 'showPreviousClue' })"
            :class="[
              !snapshot.can({ type: 'showPreviousClue' }) &&
                '!opacity-0 sm:!opacity-25',
            ]"
            @click="send({ type: 'showPreviousClue' })"
          >
            <ArrowLeftIcon />
            <span>Previous clue</span>
          </button>
          <button
            class="button button-primary-outline flex items-center justify-center gap-2"
            :disabled="!snapshot.can({ type: 'showNextClue' })"
            :aria-disabled="!snapshot.can({ type: 'showNextClue' })"
            :class="[
              !snapshot.can({ type: 'showNextClue' }) &&
                '!opacity-0 sm:!opacity-25',
            ]"
            @click="send({ type: 'showNextClue' })"
          >
            <span>Next clue</span>
            <ArrowLeftIcon class="rotate-180" />
          </button>
        </div>
      </div>
    </template>
  </Puzzle>
</template>
