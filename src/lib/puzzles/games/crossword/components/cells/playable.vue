<script setup lang="ts">
import { useFocus } from "@vueuse/core";
import { computed, inject, nextTick, ref, useId, watch } from "vue";
import CheckIcon from "~icons/sqt/check";
import NullIcon from "~icons/sqt/null";
import { use_current_clue } from "../../composables/use_current_clue";
import { CELL_SIZE } from "../../constants";
import { crossword_context_key } from "../../context";
import type { Cell } from "../../types";
import type { SharedCellProps } from "./cell.vue";

const props = withDefaults(
  defineProps<
    {
      cell: Extract<Cell, { playable: true }>;
      simple?: boolean;
    } & SharedCellProps
  >(),
  {
    simple: false,
  }
);

const context = inject(crossword_context_key)!;
const machine = context;

const g_ref = ref<SVGGElement | null>(null);

const is_selected = computed(() => {
  const { selected_cell } = machine.snapshot.value.context;
  return selected_cell.y === props.y.data && selected_cell.x === props.x.data;
});

const background_class = computed(() => {
  const { selected_cell, axis, clues_references } =
    machine.snapshot.value.context;
  if (is_selected.value) {
    return "fill-theme-yellow";
  }
  if (
    // A simple cell if for mobile view
    !props.simple &&
    // If the cell doesn't belong to a word on the current axis, it can't have related cells
    selected_cell.words[axis] !== undefined &&
    selected_cell.words[axis] === props.cell.words[axis]
  ) {
    return "fill-theme-gold/30";
  }
  const dir_to_axis = (direction: "across" | "down") =>
    direction === "across" ? "x" : "y";

  if (
    clues_references.find(({ from, to }) => {
      const from_direction = dir_to_axis(from.direction);
      const to_direction = dir_to_axis(to.direction);

      return (
        (to.index === props.cell.words[to_direction] &&
          from.index === selected_cell.words[from_direction] &&
          axis === from_direction) ||
        (from.index === props.cell.words[from_direction] &&
          to.index === selected_cell.words[to_direction] &&
          axis === to_direction)
      );
    })
  ) {
    return "fill-theme-yellow/30";
  }

  if (props.cell.filled) {
    if (props.cell.status === "incorrect") {
      return "fill-theme-red/60";
    }
    if (props.cell.status === "correct") {
      return "fill-theme-green/60";
    }
  }

  return "fill-white";
});

const is_selected_cell = computed(() => {
  const { y, x } = machine.snapshot.value.context.selected_cell;
  return props.y.data === y && props.x.data === x;
});

const { focused } = useFocus(g_ref);

watch(
  is_selected_cell,
  async (selected) => {
    await nextTick();
    const el = document.activeElement;
    // Prevent same cells from stealing focus
    if (
      el &&
      el.getAttribute("data-x") === props.x.data.toString() &&
      el.getAttribute("data-y") === props.y.data.toString()
    ) {
      return;
    }
    if (selected) {
      focused.value = true;
    }
  },
  { immediate: true }
);

const select = () => {
  machine.send({
    type: "select_cell",
    cell: {
      y: props.y.data,
      x: props.x.data,
      words: props.cell.words,
    },
  });
};

watch(focused, (focused) => {
  if (focused && !is_selected_cell.value) {
    select();
  }
});

const id = useId();

const corner_triangle = computed(() => {
  const x = props.x.display;
  const y = props.y.display;

  return [
    `M ${(x + 1) * CELL_SIZE + 1 - 16} ${y * CELL_SIZE + 1}`,
    `L ${(x + 1) * CELL_SIZE + 1} ${y * CELL_SIZE + 1}`,
    `L ${(x + 1) * CELL_SIZE + 1} ${y * CELL_SIZE + 1 + 16}`,
    "Z",
  ].join("");
});

const current_clue = use_current_clue();

const aria_label = computed(() => {
  if (!is_selected.value) {
    return undefined;
  }
  const { cell } = props;
  let content = "";
  // value
  content += "Current cell value is: ";
  if (cell.filled) {
    content += cell.value.toUpperCase();
    // status
    if (cell.status !== "none") {
      content += ` (${cell.status})`;
    }
  } else {
    content += "empty";
  }
  content += `. Current axis is: ${current_clue.value.direction}.`;
  // TODO: get rid of markdown
  content += ` Current clue is: ${current_clue.value.raw} (${current_clue.value.index}${current_clue.value.direction[0]})`;
  return content;
});

const arc_path = computed(() => {
  if (!(props.cell.shape === "circle" && props.cell.word_start))
    return undefined;
  const cx = props.x.display * CELL_SIZE + CELL_SIZE / 2 + 1;
  const cy = props.y.display * CELL_SIZE + CELL_SIZE / 2 + 1;
  const r = CELL_SIZE / 2 - 1;
  const start_angle = -Math.PI / 2;
  const end_angle = Math.PI;
  const x1 = cx + r * Math.cos(start_angle);
  const y1 = cy + r * Math.sin(start_angle);
  const x2 = cx + r * Math.cos(end_angle);
  const y2 = cy + r * Math.sin(end_angle);
  return [`M ${x1} ${y1}`, `A ${r} ${r} 0 1 1 ${x2} ${y2}`].join(" ");
});

const should_show_dividers = computed(() => {
  const settings = machine.snapshot.value.context.settings.get();

  // Always show dividers for cryptic crosswords, conditionally for regular crosswords
  return (
    context.module_name === "crypticcrossword" ||
    settings.show_multi_word_dividers
  );
});
</script>

<template>
  <g
    ref="g_ref"
    class="g cursor-pointer font-puzzle-regular"
    role="cell"
    tabindex="0"
    :disabled="machine.snapshot.value.context.ended"
    :data-x="x.data"
    :data-y="y.data"
    :aria-label="aria_label"
    @mousedown="
      (e) => {
        e.preventDefault();
      }
    "
    @click="select"
  >
    <defs>
      <clipPath :id>
        <rect
          :x="x.display * CELL_SIZE + 1"
          :y="y.display * CELL_SIZE + 1"
          :width="CELL_SIZE"
          :height="CELL_SIZE"
        />
      </clipPath>
    </defs>
    <rect
      :class="['fill-white']"
      :x="x.display * CELL_SIZE + 1"
      :y="y.display * CELL_SIZE + 1"
      :width="CELL_SIZE"
      :height="CELL_SIZE"
    />
    <rect
      :class="['stroke-foreground dark:stroke-background', background_class]"
      :x="x.display * CELL_SIZE + 1"
      :y="y.display * CELL_SIZE + 1"
      :width="CELL_SIZE"
      :height="CELL_SIZE"
      vector-effect="non-scaling-stroke"
    />
    <circle
      v-if="cell.shape === 'circle' && !cell.word_start"
      :cx="x.display * CELL_SIZE + CELL_SIZE / 2 + 1"
      :cy="y.display * CELL_SIZE + CELL_SIZE / 2 + 1"
      :r="CELL_SIZE / 2 - 1"
      class="stroke-foreground dark:stroke-background fill-transparent border-2 border-foreground dark:border-background"
      vector-effect="non-scaling-stroke"
    ></circle>
    <path
      v-if="cell.shape === 'circle' && cell.word_start"
      :d="arc_path"
      class="stroke-foreground dark:stroke-background fill-transparent border-2 border-foreground dark:border-background"
      vector-effect="non-scaling-stroke"
      fill="none"
    />
    <text
      v-if="cell.filled"
      :class="[
        'uppercase',
        cell.status === 'draft'
          ? 'fill-accent-contrast/50'
          : 'fill-accent-contrast',
      ]"
      :x="x.display * CELL_SIZE + CELL_SIZE / 2 + 1"
      :y="y.display * CELL_SIZE + 8"
      text-anchor="middle"
      dominant-baseline="hanging"
      font-size="32"
    >
      {{ cell.value }}
    </text>
    <text
      v-if="!props.simple && cell.word_start"
      class="fill-accent-contrast font-bold"
      :x="x.display * CELL_SIZE + 3"
      :y="y.display * CELL_SIZE + 3"
      text-anchor="start"
      dominant-baseline="hanging"
      font-size="10"
    >
      {{ cell.word_start }}
    </text>
    <template v-if="cell.filled">
      <template v-if="cell.status === 'revealed'">
        <path
          :d="corner_triangle"
          class="fill-theme-accent-contrast"
          vector-effect="non-scaling-stroke"
        />
        <NullIcon
          v-if="cell.status === 'revealed'"
          :x="(x.display + 1) * CELL_SIZE - 11.5"
          :y="y.display * CELL_SIZE - 2"
          :width="16"
          :height="16"
          class="text-accent-contrast-overlay"
        />
      </template>
      <line
        v-else-if="cell.status === 'incorrect'"
        :x1="x.display * CELL_SIZE + 1"
        :y1="(y.display + 1) * CELL_SIZE + 1"
        :x2="(x.display + 1) * CELL_SIZE + 1"
        :y2="y.display * CELL_SIZE + 1"
        class="stroke-theme-red/70"
        :stroke-width="6"
        vector-effect="non-scaling-stroke"
        :style="{
          clipPath: `url(#${id})`,
        }"
      />
      <template v-if="cell.status === 'correct'">
        <path
          :d="corner_triangle"
          class="fill-theme-accent-contrast"
          vector-effect="non-scaling-stroke"
          :style="{
            clipPath: `url(#${id})`,
          }"
        />
        <CheckIcon
          :x="(x.display + 1) * CELL_SIZE - 7.5"
          :y="y.display * CELL_SIZE + 2"
          :width="8"
          :height="8"
          class="text-accent-contrast-overlay"
        />
      </template>
    </template>
    <!-- Left divider: space separator (thin rectangle) -->
    <rect
      v-if="
        should_show_dividers &&
        (simple
          ? cell.dividers.left === 'space' || cell.dividers.top === 'space'
          : cell.dividers.left === 'space')
      "
      class="fill-foreground dark:fill-background-alt"
      :x="x.display * CELL_SIZE - 3"
      :y="y.display * CELL_SIZE + 1"
      :width="4"
      :height="CELL_SIZE"
    />
    <!-- Left divider: hyphen separator (thin rectangle) -->
    <rect
      v-if="
        should_show_dividers &&
        (simple
          ? cell.dividers.left === 'hyphen' || cell.dividers.top === 'hyphen'
          : cell.dividers.left === 'hyphen')
      "
      class="fill-foreground dark:fill-background-alt"
      :x="x.display * CELL_SIZE + 1 - 3"
      :y="y.display * CELL_SIZE + CELL_SIZE / 2"
      :width="6"
      :height="2"
    />
    <!-- Top divider: space separator (thin rectangle) -->
    <rect
      v-if="should_show_dividers && !simple && cell.dividers.top === 'space'"
      class="fill-foreground dark:fill-background-alt"
      :x="x.display * CELL_SIZE + 1"
      :y="y.display * CELL_SIZE - 3"
      :width="CELL_SIZE"
      :height="4"
    />
    <!-- Top divider: hyphen separator (thin rectangle) -->
    <rect
      v-if="should_show_dividers && !simple && cell.dividers.top === 'hyphen'"
      class="fill-foreground dark:fill-background-alt"
      :x="x.display * CELL_SIZE + CELL_SIZE / 2"
      :y="y.display * CELL_SIZE + 1 - 3"
      :width="2"
      :height="6"
    />
  </g>
</template>

<style scoped>
.g:focus-visible {
  outline: 2px solid transparent !important;
  outline-offset: 2px !important;
}
</style>
