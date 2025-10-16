<script setup lang="ts">
import { computed } from "vue";
import type { ThemeColor } from "~/lib/core/content";
import QuizmasterflashIcon from "~icons/sqt/quizmasterflash";
import type { Coordinates } from "../types";

const props = defineProps<{
  clue_coordinates: Coordinates | null;
  remaining_guesses_count: number;
  distance: number;
  max_distance: number;
  formatted_distance: string;
}>();

const distance_percentage = computed(() =>
  props.clue_coordinates
    ? 100 -
      (Math.pow(props.distance, 0.5) / Math.pow(props.max_distance, 0.5)) * 100
    : 0
);

const progress_color = computed(() => {
  let color: ThemeColor | undefined = undefined;
  const d = props.distance;

  if (d <= 1000) {
    color = "red";
  } else if (d <= 3000) {
    color = "orange";
  } else if (d <= 10000) {
    color = "yellow";
  }

  if (!color) {
    return color;
  }
  return `var(--color-theme-${color})`;
});
</script>

<template>
  <div class="relative px-4">
    <div class="relative pr-4">
      <div
        class="bg-utility-black dark:bg-background-alt rounded-full h-2.5 p-[2px]"
      >
        <div
          class="bg-accent h-full rounded-full transition-all will-change-[width] ease-in-out duration-500"
          :style="{
            width: `${distance_percentage}%`,
            '--accent-color': progress_color,
          }"
        ></div>
      </div>
      <QuizmasterflashIcon
        class="absolute right-0 top-1/2 size-10 -translate-y-1/2 rounded-full border-2 border-utility-black"
      />
    </div>
    <div class="mt-2 font-subheading text-sm text-left px-1">
      <span class="tabular-nums">{{ formatted_distance }}</span
      >km away &middot;
      <span :class="{ 'text-theme-red': remaining_guesses_count === 1 }">
        <span class="tabular-nums">{{ remaining_guesses_count }}</span>
        guess{{ remaining_guesses_count === 1 ? "" : "es" }} left
      </span>
    </div>
  </div>
</template>
