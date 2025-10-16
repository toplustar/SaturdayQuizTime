<script setup lang="ts">
import { useFocus } from "@vueuse/core";
import { computed, nextTick, ref, watch } from "vue";
import { INPUT_NUMBERS } from "../constants";
import type { Cell, Coords } from "../types";
import { are_coords_equal } from "../utils/coords";

const props = defineProps<{
  selected_cell: Coords;
  related_cells: Array<Coords>;
  value_of_selected_cell: number | null;
  cell: Cell & { coords: Coords };
}>();

const emit = defineEmits<{
  select_cell: [coords: Coords];
}>();

const is_selected_cell = computed(() =>
  are_coords_equal(props.cell.coords, props.selected_cell)
);
const is_related_cell = computed(() =>
  props.related_cells.find((c) => are_coords_equal(c, props.cell.coords))
);

const button_ref = ref<HTMLButtonElement | null>(null);

const { focused } = useFocus(button_ref);

const select = () => {
  emit("select_cell", props.cell.coords);
};

watch(
  is_selected_cell,
  async (selected) => {
    if (selected && !focused.value) {
      await nextTick();
      focused.value = true;
    }
  },
  { immediate: true }
);

watch(
  () => props.cell.value,
  () => {
    if (!focused.value) {
      focused.value = true;
    }
  }
);

watch(focused, (focused) => {
  if (focused && !is_selected_cell.value) {
    select();
  }
});
</script>

<template>
  <div
    :class="[
      'flex items-center justify-center aspect-square font-puzzle-mono text-3xl',
      cell.given
        ? 'bg-[#eceafd] dark:bg-[#0F0C0E]'
        : 'bg-white dark:bg-[#252222]',
    ]"
  >
    <button
      ref="button_ref"
      :class="[
        'cell-button w-full h-full flex items-center justify-center relative transition-colors duration-150 cursor-pointer',
        is_selected_cell
          ? cell.given
            ? 'bg-[#c0b8fa] dark:bg-theme-beige/60'
            : 'bg-theme-yellow/90 dark:bg-theme-blue/90 dark:fill-black'
          : is_related_cell
            ? 'bg-theme-pink/10 dark:bg-theme-blue/10'
            : null,
      ]"
      @click="select"
    >
      <svg
        v-if="cell.value !== null"
        xmlns="http://www.w3.org/2000/svg"
        class="w-full h-full"
        viewBox="0 0 100 100"
      >
        <text
          x="50%"
          y="55%"
          dominant-baseline="middle"
          text-anchor="middle"
          font-size="80"
          :class="[
            'fill-black font-puzzle-mono select-none transition-colors',
            is_selected_cell ? 'dark:fill-black' : 'dark:fill-theme-beige',
          ]"
        >
          {{ cell.value }}
        </text>
        <circle
          v-if="
            (is_selected_cell || value_of_selected_cell === cell.value) &&
            !cell.is_duplicate
          "
          cx="50"
          cy="50"
          r="45"
          fill="none"
          stroke="black"
          stroke-width="5"
          :class="[
            is_selected_cell ? 'dark:stroke-black' : 'dark:stroke-theme-beige',
          ]"
        />

        <circle
          v-if="
            (is_selected_cell || value_of_selected_cell === cell.value) &&
            cell.is_duplicate
          "
          cx="50"
          cy="50"
          r="45"
          fill="none"
          stroke="black"
          stroke-width="5"
          stroke-dasharray="212.2"
          :class="[
            is_selected_cell ? 'dark:stroke-black' : 'dark:stroke-theme-beige',
          ]"
          transform="rotate(90 50 50)"
        />
        <circle
          v-if="cell.is_duplicate"
          cx="85"
          cy="85"
          r="10"
          :class="[
            is_selected_cell ? 'dark:fill-black' : 'dark:fill-theme-red',
          ]"
        />
        <!-- Diagonal line for incorrect cell -->
        <line
          v-if="!cell.given && cell.marked_incorrect"
          x1="0"
          y1="100"
          x2="100"
          y2="0"
          stroke="red"
          stroke-width="5"
          class="dark:stroke-theme-red"
        />

        <polygon
          v-if="!cell.given && cell.revealed"
          points="100,0 100,20 80,0"
          fill="black"
          class="dark:fill-theme-beige"
        />
      </svg>

      <!-- Candidate numbers -->
      <div
        v-if="!cell.given && cell.value === null"
        class="grid grid-cols-3 gap-[1px] w-full h-full absolute inset-0 font-puzzle-mono p-0.5"
      >
        <div v-for="n in INPUT_NUMBERS" :key="n" class="aspect-square relative">
          <svg
            v-if="cell.candidates.includes(n)"
            xmlns="http://www.w3.org/2000/svg"
            class="w-full h-full"
            viewBox="0 0 100 100"
          >
            <text
              x="50%"
              y="50%"
              dominant-baseline="middle"
              text-anchor="middle"
              font-size="100"
              :class="[
                'fill-black font-puzzle-mono select-none',
                is_selected_cell ? 'dark:fill-black' : 'dark:fill-theme-beige',
              ]"
            >
              {{ n }}
            </text>
          </svg>
        </div>
      </div>
    </button>
  </div>
</template>

<style scoped>
.cell-button:focus-visible {
  outline: 2px solid transparent !important;
  outline-offset: 2px !important;
}
</style>
