<script setup lang="ts">
import type { Cell } from "../../types";
import PlayableCell from "./playable.vue";
import UnplayableCell from "./unplayable.vue";

export interface SharedCellProps {
  y: {
    display: number;
    data: number;
  };
  x: {
    display: number;
    data: number;
  };
}

defineProps<
  {
    cell: Cell;
  } & SharedCellProps
>();
</script>

<template>
  <PlayableCell v-if="cell.playable" v-bind="{ cell, x, y }" />
  <UnplayableCell v-else v-bind="{ cell, x, y }" />
</template>
