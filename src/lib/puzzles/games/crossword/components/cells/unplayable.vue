<script setup lang="ts">
import { CELL_SIZE } from "../../constants";
import type { Cell } from "../../types";
import type { SharedCellProps } from "./cell.vue";

defineProps<
  {
    cell: Extract<Cell, { playable: false }>;
  } & SharedCellProps
>();
</script>

<template>
  <g>
    <rect
      class="stroke-foreground dark:stroke-background fill-foreground dark:fill-background-alt"
      :x="x.display * CELL_SIZE + 1"
      :y="y.display * CELL_SIZE + 1"
      :width="CELL_SIZE"
      :height="CELL_SIZE"
      vector-effect="non-scaling-stroke"
    />
  </g>
</template>
