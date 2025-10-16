<script setup lang="ts">
import { useActor } from "@xstate/vue";
import { Swiper } from "swiper";
import "swiper/css";
import "swiper/css/a11y";
import "swiper/css/effect-cube";
import { A11y } from "swiper/modules";
import { computed, ref, watch } from "vue";
import {
  Puzzle,
  type PuzzleProps,
  type PuzzlePropsModule,
} from "~/lib/puzzles/components/puzzle";
import { format_share_text } from "~/lib/puzzles/utils/format_share_text";
import ChevronIcon from "~icons/sqt/chevron";
import { use_puzzle } from "../../../composables/use_puzzle";
import { fire_confetti } from "../../../confetti";
import { cryptex_machine } from "../machine";
import { cryptex_client_module } from "../modules/client";

const props = defineProps<
  PuzzleProps & {
    module: PuzzlePropsModule<typeof cryptex_client_module>;
  }
>();

const puzzle = use_puzzle({
  module: cryptex_client_module,
  props,
  pausable: true,
  create_game_machine: ({ persist_game_state }) => {
    const machine = useActor(cryptex_machine, {
      inspect: persist_game_state(),
      input: {
        columns: props.module.data.rows,
        solution: props.module.data.solution,
      },
    });

    return {
      machine,
      get_end_game_props: ({ seconds }) => ({
        edition: props.edition,
        seconds,
        moves: machine.snapshot.value.context.moves,
        hints_used: machine.snapshot.value.context.hints_used,
      }),
    };
  },
});

const { snapshot, send } = puzzle.game_machine;

const swiper_refs = ref<Array<HTMLDivElement & { swiper?: Swiper }>>([]);

watch(
  () => swiper_refs.value.length,
  (length) => {
    if (length === 0) {
      return;
    }

    for (let i = 0; i < swiper_refs.value.length; i++) {
      const swiper_ref = swiper_refs.value[i];
      const swiper = new Swiper(swiper_ref, {
        loop: true,
        direction: "vertical",
        slidesPerView: 5,
        spaceBetween: 5,
        centeredSlides: true,
        modules: [A11y],
        a11y: {
          enabled: true,
        },
        initialSlide: snapshot.value.context.indices[i],
      });
      swiper.on("realIndexChange", ({ realIndex }) => {
        send({
          type: "updateIndex",
          column_index: i,
          index: realIndex % snapshot.value.context.columns[0].length,
          notify_end: () => {
            puzzle.machine.send({ type: "end" });
            fire_confetti();
            for (const { swiper } of swiper_refs.value) {
              swiper?.disable();
            }
          },
        });
      });
      if (snapshot.value.context.ended) {
        swiper.disable();
      }
    }
  },
  {
    immediate: true,
  }
);

const duplicated_columns = computed(() =>
  snapshot.value.context.columns.map((column) => column.concat(column, column))
);

const columns_length = computed(() => snapshot.value.context.columns.length);
const is_slide_next_disabled = (columnIndex: number) =>
  !snapshot.value.can({
    type: "updateIndex",
    column_index: columnIndex,
    index:
      (swiper_refs.value[columnIndex]?.swiper?.realIndex ?? 0 + 1) %
      columns_length.value,
  });
const is_slide_prev_disabled = (columnIndex: number) =>
  !snapshot.value.can({
    type: "updateIndex",
    column_index: columnIndex,
    index:
      (((swiper_refs.value[columnIndex]?.swiper?.realIndex ?? 0 - 1) %
        columns_length.value) +
        columns_length.value) %
      columns_length.value,
  });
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
        :title="module.data.solution"
        :message="module.ui.won"
        :share_text="
          format_share_text(
            {
              edition,
              metadata: module.metadata,
              hints: snapshot.context.hints_used > 0,
            },
            ['⏱️', puzzle.time.value],
            ['🕹️', snapshot.context.moves, 'moves']
          )
        "
        :stats="[
          { label: 'Time', value: puzzle.time.value },
          { label: 'Hints', value: snapshot.context.hints_used.toString() },
        ]"
      >
      </Puzzle.EndPanel>
      <Puzzle.Header />
    </template>

    <template #content>
      <div
        class="flex-1 p-4 flex flex-col w-full justify-start max-w-lg mx-auto"
      >
        <div
          class="grid gap-x-1 place-items-center px-1"
          :style="{
            gridTemplateColumns: `repeat(${columns_length}, minmax(0, 1fr))`,
          }"
        >
          <button
            v-for="(_, i) in snapshot.context.columns"
            :key="i"
            class="button button-primary min-touch-target p-1.5 rounded-full"
            :disabled="is_slide_next_disabled(i)"
            :aria-disabled="is_slide_next_disabled(i)"
            @click="swiper_refs[i].swiper?.slideNext()"
          >
            <ChevronIcon class="rotate-180 w-4 h-4" />
            <span class="sr-only">Show next letter</span>
          </button>
        </div>
        <div class="relative">
          <div
            class="my-2 relative w-full h-[--game-container-height] bg-foreground border-4 border-foreground rounded-xl overflow-hidden"
          >
            <div
              class="grid gap-x-1 h-[--column-height] absolute inset-0 -translate-y-[6%]"
              :style="{
                gridTemplateColumns: `repeat(${columns_length}, minmax(0, 1fr))`,
              }"
            >
              <div
                v-for="(column, i) in duplicated_columns"
                :key="i"
                ref="swiper_refs"
                class="swiper w-full !h-[var(--column-height)]"
              >
                <div class="swiper-wrapper">
                  <div
                    v-for="(letter, j) in column"
                    :key="j"
                    class="swiper-slide !bg-center !bg-cover !w-[var(--slide-width)] !h-auto"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 100 100"
                      class="select-none bg-background-alt rounded-md"
                    >
                      <text
                        x="50%"
                        y="67.5%"
                        dominant-baseline="middle"
                        text-anchor="middle"
                        font-size="70"
                        class="fill-foreground font-puzzle-medium uppercase"
                      >
                        {{ letter }}
                      </text>
                    </svg>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="32"
            height="32"
            viewBox="0 0 24 24"
            class="absolute -left-6 top-1/2 -translate-y-1/2"
          >
            <path
              fill="currentColor"
              d="M9.53 5.47a.75.75 0 0 0-1.06 0v13.06a.75.75 0 0 0 1.06 0l6-6a.75.75 0 0 0 0-1.06z"
            />
          </svg>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="32"
            height="32"
            viewBox="0 0 24 24"
            class="absolute -right-6 top-1/2 -translate-y-1/2 rotate-180"
          >
            <path
              fill="currentColor"
              d="M9.53 5.47a.75.75 0 0 0-1.06 0v13.06a.75.75 0 0 0 1.06 0l6-6a.75.75 0 0 0 0-1.06z"
            />
          </svg>
        </div>

        <div
          class="grid gap-x-1 place-items-center px-1"
          :style="{
            gridTemplateColumns: `repeat(${columns_length}, minmax(0, 1fr))`,
          }"
        >
          <button
            v-for="(_, i) in snapshot.context.columns"
            :key="i"
            class="button button-primary min-touch-target p-1.5 rounded-full"
            :disabled="is_slide_prev_disabled(i)"
            :aria-disabled="is_slide_prev_disabled(i)"
            @click="swiper_refs[i].swiper?.slidePrev()"
          >
            <ChevronIcon class="w-4 h-4" />
            <span class="sr-only">Show previous letter</span>
          </button>
        </div>
        <div class="mt-8 flex justify-between items-center gap-2">
          <button
            class="button border-2 border-foreground"
            :disabled="!snapshot.can({ type: 'showHints' })"
            :aria-disabled="!snapshot.can({ type: 'showHints' })"
            @click="send({ type: 'showHints' })"
          >
            Hint
          </button>
          <span
            class="font-subheading text-sm text-foreground transition-opacity duration-300 ease-in-out"
            :class="{
              'opacity-0': !snapshot.context.show_hints,
              'opacity-100': snapshot.context.show_hints,
            }"
          >
            <span v-if="snapshot.context.correct_letters === 1"
              >{{ snapshot.context.correct_letters }} letter is in the correct
              position</span
            >
            <span v-else
              >{{ snapshot.context.correct_letters }} letters are in the correct
              position</span
            >
          </span>
        </div>
      </div>
    </template>
  </Puzzle>
</template>

<style>
:root {
  --number-of-columns: 5;
  --gutter-width: 5px;
  --container-border-width: 4px;
  --container-padding: 1rem;
  --container-max-width: 32rem;

  /* Calculate the slide width, factoring in the container's max width */
  --slide-width: calc(
    (
        min(100vw, var(--container-max-width)) -
          (2 * var(--container-border-width)) - (2 * var(--container-padding)) -
          ((var(--number-of-columns) - 1) * var(--gutter-width))
      ) /
      var(--number-of-columns)
  );
  --half-slide-width: calc(var(--slide-width) / 2);

  /* Calculate column height: slide-width * 6 + gap * 5 */
  --column-height: calc((var(--slide-width) * 5) + (var(--gutter-width) * 4));
  --game-container-height: calc(
    (var(--slide-width) * 4.5) + (var(--gutter-width) * 4)
  );
}
</style>
