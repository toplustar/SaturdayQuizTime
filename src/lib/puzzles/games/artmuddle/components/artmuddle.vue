<script setup lang="ts">
import { useActor } from "@xstate/vue";
import { computed, ref, watch } from "vue";
import {
  Puzzle,
  type PuzzleProps,
  type PuzzlePropsModule,
} from "~/lib/puzzles/components/puzzle";
import { format_share_text } from "~/lib/puzzles/utils/format_share_text";
import { compose_animations } from "../../../animations";
import { use_aspect_ratio_fit } from "../../../composables/use_aspect_ratio_fit";
import { use_puzzle } from "../../../composables/use_puzzle";
import { fire_confetti } from "../../../confetti";
import { artmuddle_machine } from "../machine";
import { artmuddle_client_module } from "../modules/client";
import Piece from "./piece.vue";

const props = defineProps<
  PuzzleProps & {
    module: PuzzlePropsModule<typeof artmuddle_client_module>;
  }
>();

const puzzle = use_puzzle({
  module: artmuddle_client_module,
  props,
  pausable: true,
  create_game_machine: ({ persist_game_state }) => {
    const machine = useActor(artmuddle_machine, {
      inspect: persist_game_state(),
      input: {
        sequence: props.module.data.sequence,
      },
    });

    return {
      machine,
      get_end_game_props: ({ seconds }) => ({
        edition: props.edition,
        moves: machine.snapshot.value.context.moves,
        seconds,
        gave_up: machine.snapshot.value.context.gave_up,
      }),
    };
  },
});

const { snapshot, send } = puzzle.game_machine;

const ELEMENTS_PER_ROW = 5;
const pieces = computed(() =>
  snapshot.value.context.sequence.map((index) => {
    const row = Math.ceil(index / ELEMENTS_PER_ROW);
    let col = index % ELEMENTS_PER_ROW;
    if (col === 0) {
      col = ELEMENTS_PER_ROW;
    }
    return { col, row };
  })
);

const correct_pieces = computed(
  () => snapshot.value.context.validity.filter(Boolean).length
);
const correct_percentage = computed(
  () => (correct_pieces.value / pieces.value.length) * 100
);

const number_of_pieces = computed(() => pieces.value.length);

const can_give_up = ref(false);
watch(
  [
    () => puzzle.machine.snapshot.value.context.timer,
    () => snapshot.value.context.moves,
  ],
  ([timer, moves]) => {
    if (!can_give_up.value && timer >= 15 && moves >= 10) {
      can_give_up.value = true;
    }
  }
);

const container_ref = ref<HTMLDivElement | null>(null);
const { style } = use_aspect_ratio_fit(container_ref);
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
        :title="module.data.title"
        :subtitle="module.data.artist"
        :message="module.ui.won"
        :share_text="
          format_share_text(
            {
              edition,
              metadata: module.metadata,
            },
            ['⏱️', puzzle.time.value],
            ['🕹️', snapshot.context.moves, 'moves']
          )
        "
        :stats="[
          { label: 'Time', value: puzzle.time.value },
          { label: 'Moves', value: snapshot.context.moves.toString() },
        ]"
      >
      </Puzzle.EndPanel>

      <Puzzle.Header>
        <template #right>
          <Transition v-bind="compose_animations(['base', 'fade'])">
            <button
              v-if="snapshot.can({ type: 'giveup' }) && can_give_up"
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
        ref="container_ref"
        class="flex-1 py-4 px-2 flex flex-col max-w-lg w-full mx-auto justify-center items-center"
      >
        <div class="grid grid-cols-5 transition-[gap] aspect-square" :style>
          <Piece
            v-for="(piece, index) in pieces"
            :key="index"
            :image="module.data.image.src"
            :ended="snapshot.context.ended"
            v-bind="piece"
            :index
            @swap="
              (payload) =>
                send({
                  type: 'swap',
                  ...payload,
                  notify_end: () => {
                    fire_confetti();
                    puzzle.machine.send({ type: 'end' });
                  },
                })
            "
          />
        </div>
        <div
          v-if="parseInt(edition) > 244 && parseInt(edition) < 250"
          class="mt-2.5 text-sm text-center"
        >
          By {{ module.data.artist }}.<br />
          <a class="underline" href="/blog/march-muddleness/"
            >Learn more about this week's art.</a
          >
        </div>
      </div>
    </template>

    <template #footer>
      <div
        class="sticky bottom-0 bg-background-alt pt-4 pb-safe-offset-4 px-4 rounded-t-[1.5rem] z-10 max-w-lg w-full mx-auto"
      >
        <div class="flex items-center justify-between text-sm">
          <span class="text-center font-subheading text-foreground"
            >Pieces in correct position</span
          >
          <span class="text-center font-subheading text-foreground tabular-nums"
            >{{ correct_pieces }}/{{ number_of_pieces }}</span
          >
        </div>
        <div
          class="mt-2 flex-1 bg-utility-black rounded-full h-2.5 border-2 border-foreground/25 relative overflow-hidden"
        >
          <div
            class="absolute left-0 top-0 bottom-0 bg-accent rounded-full transition-[width] will-change-[width]"
            :style="{ width: `${correct_percentage}%` }"
          ></div>
        </div>
      </div>
    </template>
  </Puzzle>
</template>
