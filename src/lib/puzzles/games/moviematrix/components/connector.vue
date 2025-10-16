<script setup lang="ts">
import { computed } from "vue";
import type { Side } from "../types";

const props = defineProps<{
  side: Side;
}>();

const dir = computed(() =>
  props.side === "top" || props.side === "bottom" ? "horizontal" : "vertical"
);
</script>

<template>
  <div
    :class="[
      'flex justify-center',
      {
        horizontal: 'h-3 col-span-3',
        vertical: 'w-3 flex-col',
      }[dir],
      (side === 'right' || side === 'bottom') && 'rotate-180',
      side === 'right' && 'col-start-3 row-start-2',
      side === 'bottom' && 'col-start-1 row-start-3',
    ]"
  >
    <div
      :class="[
        'relative flex justify-between',
        {
          horizontal: 'w-[72%]',
          vertical: 'h-[76%] flex-col',
        }[dir],
      ]"
    >
      <div
        :class="[
          'absolute inset-0 bg-foreground',
          {
            horizontal: 'h-[2px]',
            vertical: 'w-[2px]',
          }[dir],
        ]"
      ></div>
      <div
        v-for="i in 4"
        :key="i"
        :class="[
          'bg-foreground',
          {
            horizontal: 'h-1.5 w-[2px]',
            vertical: 'h-[2px] w-1.5',
          }[dir],
        ]"
      />
    </div>
  </div>
</template>
