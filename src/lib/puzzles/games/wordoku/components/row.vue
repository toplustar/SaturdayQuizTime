<script setup lang="ts">
import { computed } from "vue";
import type { EventFrom } from "xstate";
import type { wordoku_machine } from "../machine";
import type { Piece } from "../types";
import RowCard from "./row_card.vue";

const props = defineProps<{
  word_index: number;
  class?: string;
  pieces: Array<Piece | null>;
  send: (event: EventFrom<typeof wordoku_machine>) => void;
  notify_end: () => void;
  ended: boolean;
  on_show: () => void;
  on_hide: () => void;
}>();

const all_pieces = computed(
  () =>
    [
      props.pieces.find((piece) => !piece?.is_in_deck && piece?.index === 0) ??
        null,
      props.pieces.find((piece) => !piece?.is_in_deck && piece?.index === 1) ??
        null,
      props.pieces.find((piece) => !piece?.is_in_deck && piece?.index === 2) ??
        null,
    ] as const
);
</script>

<template>
  <div :class="['grid grid-cols-subgrid gap-1', $props.class]">
    <RowCard
      v-for="(piece, index) in all_pieces"
      :key="`${all_pieces.map((p) => p?.id)}${piece?.letter ?? '_'}${index}`"
      :piece
      :ended
      :word_index
      :index
      :send
      :notify_end
      @show="on_show"
      @hide="on_hide"
    />
  </div>
</template>
