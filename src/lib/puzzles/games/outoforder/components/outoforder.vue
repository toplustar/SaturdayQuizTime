<script setup lang="ts">
import { useActor } from "@xstate/vue";
import { computed, nextTick, ref } from "vue";
import { fire_confetti } from "~/lib/puzzles/confetti";
import { format_share_text } from "~/lib/puzzles/utils/format_share_text";
import {
  Puzzle,
  type PuzzleProps,
  type PuzzlePropsModule,
} from "../../../components/puzzle";
import { use_puzzle } from "../../../composables/use_puzzle";
import { ANIMATION_DELAY, ANIMATION_DURATION } from "../constants";
import { outoforder_machine } from "../machine";
import { outoforder_client_module } from "../modules/client";
import ItemCard from "./item_card.vue";

const props = defineProps<
  PuzzleProps & {
    module: PuzzlePropsModule<typeof outoforder_client_module>;
  }
>();

const puzzle = use_puzzle({
  module: outoforder_client_module,
  props,
  pausable: false,
  create_game_machine: ({ persist_game_state }) => {
    const machine = useActor(outoforder_machine, {
      inspect: persist_game_state(),
      input: {
        outoforder: props.module.data,
      },
    });

    return {
      machine,
      get_end_game_props: () => ({
        edition: props.edition,
        guesses: machine.snapshot.value.context.guesses.map((guess) =>
          guess.map((v) => v.correct)
        ),
      }),
    };
  },
});

const { snapshot, send } = puzzle.game_machine;

const share_text = computed(() => {
  const { items, guesses } = snapshot.value.context;

  const score = guesses
    .map((row) => {
      return row.map((item) => (item.correct ? "🟢" : "⚫")).join(""); // Join each row's items into a single string
    })
    .join("\n"); // Join rows with line breaks

  return (
    format_share_text({
      edition: props.edition,
      metadata: props.module.metadata,
      description: `${items.filter((i) => i.correct).length}/${items.length}`,
    }) + `\n${score}`
  );
});

const message = computed(() => {
  const total_correct = snapshot.value.context.items.filter(
    (i) => i.correct
  ).length;
  const total_items = snapshot.value.context.items.length;
  const percentage = Math.round((total_correct / total_items) * 100);

  // Get the guesses and determine the number of attempts taken to succeed
  const guesses = snapshot.value.context.guesses;
  const successful_guess_index = guesses.findIndex((guess) =>
    guess.every((item) => item.correct)
  );

  if (successful_guess_index === 0) {
    // Guessed correctly on the first try
    return props.module.ui.perfect;
  } else if (successful_guess_index === 1) {
    // Guessed correctly on the second try
    return props.module.ui.great;
  } else if (successful_guess_index === 2) {
    // Guessed correctly on the third try
    return props.module.ui.good;
  } else if (successful_guess_index === -1 && guesses.length === 3) {
    // Failed on all three attempts, determine message based on percentage
    if (percentage > 70) {
      return props.module.ui.close;
    } else if (percentage > 40) {
      return props.module.ui.average;
    } else {
      return props.module.ui.lost;
    }
  }

  // Default to 'lost' if no specific condition matches
  return props.module.ui.lost;
});

const title = computed(() => {
  const { items } = snapshot.value.context;
  return `${items.filter((i) => i.correct).length} out of ${items.length}`;
});

const submit_guess = () => {
  send({
    type: "guess",
    reorder: async () => {
      await nextTick();
      const { items, guesses } = snapshot.value.context;

      const count: number = (() => {
        // First try, all must be correct
        if (guesses.length === 1) {
          return items.length;
        }

        if (guesses.length === 2) {
          const old_guess = guesses.at(-2)!;
          const new_guess = guesses.at(-1)!;
          const diff = new_guess.map((item, i) => {
            const old_item = old_guess[i];
            if (old_item.correct) {
              return {
                ...item,
                correct: false,
              };
            }
            return item;
          });

          return diff.filter((e) => e.correct).length;
        }

        return items.filter((item) => item.revealed === "end").length;
      })();

      setTimeout(
        () => {
          send({ type: "reorder_as_solution" });
          if (items.every((item) => item.correct)) {
            fire_confetti();
          }
          puzzle.machine.send({ type: "end" });
        },
        (count + 1) * ANIMATION_DELAY
      );
    },
  });
};

const rerender = ref(0);

const swap = (payload: { from: number; to: number }) => {
  send({ type: "swap", ...payload });
  setTimeout(() => {
    rerender.value++;
  }, ANIMATION_DURATION);
};
</script>

<template>
  <Puzzle
    v-bind="{ puzzle }"
    content_class="overflow-y-auto"
    :style="{
      '--animation-duration': `${ANIMATION_DURATION}ms`,
    }"
  >
    <template #help>
      <slot name="help" />
    </template>
    <template #disclaimer>
      <slot name="disclaimer" />
    </template>
    <template #meta>
      <Puzzle.EndPanel :title :message :share_text>
        <div class="grid gap-1 select-none">
          <div
            v-for="(row, rowIndex) in snapshot.context.guesses"
            :key="rowIndex"
            class="flex gap-1 mx-auto"
          >
            <div
              v-for="item in row"
              :key="`${rowIndex}${item.position}`"
              :class="[item.correct ? 'bg-theme-green' : 'bg-utility-black']"
              class="circle-with-text question-number flex w-4 h-4 aspect-square items-center justify-center rounded-full font-heading text-2xl leading-none border-3 border-utility-black"
            ></div>
          </div>
        </div>
      </Puzzle.EndPanel>

      <Puzzle.Header />
    </template>

    <template #content>
      <div class="flex-1 p-5 md-mb-dn:py-2.5">
        <div class="relative max-w-sm mx-auto">
          <div
            class="absolute z-0 inset-0 flex flex-col justify-between items-center gap-2 md-mb-dn:gap-1"
          >
            <h2 class="font-subheading uppercase text-base sm-mb:text-sm">
              {{ module.data.axis.top }}
            </h2>
            <div
              class="bg-utility-black/20 w-[2px] h-full grow dark:bg-theme-beige/60"
            ></div>
            <h2 class="font-subheading uppercase text-base sm-mb:text-sm">
              {{ module.data.axis.bottom }}
            </h2>
          </div>
          <div class="py-10 relative z-10 md-mb-dn:py-8 px-8">
            <div class="grid gap-3.5 md-mb-dn:gap-2">
              <TransitionGroup :key="rerender" name="tile">
                <ItemCard
                  v-for="(item, index) in snapshot.context.items"
                  :key="item.position"
                  :item
                  :index
                  :context="snapshot.context"
                  @swap="swap"
                />
              </TransitionGroup>
            </div>
          </div>
        </div>
      </div>
    </template>
    <template #footer>
      <div
        class="sticky bottom-0 bg-background-alt pt-4 pb-safe-offset-4 px-4 rounded-t-[1.5rem] z-10 max-w-lg w-full mx-auto"
      >
        <p v-if="module.data.disclaimer" class="mb-2.5 text-sm text-center">
          {{ module.data.disclaimer }}
        </p>
        <div class="flex items-center justify-between relative gap-2">
          <div class="font-subheading text-sm flex items-center gap-2">
            <span>
              Guesses remaining:
              <span class="sr-only">
                {{ snapshot.context.guesses_remaining }}
              </span>
            </span>
            <div class="flex items-center justify-center gap-1 -translate-y-px">
              <span
                v-for="i in snapshot.context.guesses_remaining"
                :key="i"
                class="w-3 h-3 bg-foreground rounded-full text-utility-white text-xs flex items-center justify-center"
              ></span>
            </div>
          </div>
          <button
            :disabled="!snapshot.can({ type: 'guess' })"
            class="button button-primary-outline"
            @click="submit_guess"
          >
            Submit
          </button>
        </div>
      </div>
    </template>
  </Puzzle>
</template>

<style>
.flippable {
  transform-style: preserve-3d;
}
.flippable__face {
  backface-visibility: hidden;
  position: absolute;
  width: 100%;
  height: 100%;
}
.tile-move {
  transition: transform var(--animation-duration) ease;
}
</style>
