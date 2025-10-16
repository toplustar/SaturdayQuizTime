<script setup lang="ts">
import { computed } from "vue";
import type { Grid, Movie, Side } from "../types";
import { get_sides, is_row_complete } from "../utils";

const props = defineProps<{
  side: Side;
  movie: Movie;
  grid: Grid;
  ended: boolean;
}>();

const items = computed(() => {
  const cells = props.grid
    .map((row, y) =>
      row.map((cell, x) =>
        cell
          ? {
              ...cell,
              coords: { y, x },
            }
          : null
      )
    )
    .flat()
    .filter(
      (cell) => cell !== null && get_sides(cell.coords).includes(props.side)
    );

  return cells.map((cell) => cell!.label);
});
const revealed = computed(
  () => props.ended || is_row_complete(props.side, props.grid)
);
</script>

<template>
  <div
    :class="[
      'flippable transition-transform duration-500 font-subheading text-center uppercase h-16 lg:h-20',
      revealed && '[transform:rotateX(180deg)]',
    ]"
  >
    <div
      class="flippable__face bg-background-alt text-foreground rounded-md overflow-hidden flex items-center justify-center"
    >
      ?
    </div>
    <div
      :style="{
        '--accent-color': `var(--color-theme-${movie.color})`,
      }"
      class="relative flippable__face bg-accent text-utility-black [transform:rotateX(180deg)] inset-0 rounded-md overflow-hidden"
    >
      <div class="w-full h-full flex items-center justify-center px-5">
        <div v-if="revealed" class="translate-y-px">
          <h2 class="text-balance leading-[0.9]">
            {{ movie.title }} ({{ movie.year }})
          </h2>
          <h3
            class="font-body font-normal text-balance mt-1 text-sm leading-[1]"
          >
            {{ items.join(", ") }}
          </h3>
        </div>
      </div>
    </div>
  </div>
</template>
