<script setup lang="ts">
import {
  CollapsibleContent,
  CollapsibleRoot,
  CollapsibleTrigger,
} from "radix-vue";
import { ref } from "vue";
import ChevronIcon from "~icons/sqt/chevron";

const { year, start_open } = defineProps<{
  year: number;
  start_open: boolean;
}>();

const open = ref(start_open);
</script>

<template>
  <CollapsibleRoot v-model:open="open" :default-open="start_open">
    <CollapsibleTrigger class="w-full">
      <span class="p-4 gap-2 flex justify-between text-utility-black">
        <h2 class="font-heading text-left text-3xl">{{ year }}</h2>
        <ChevronIcon
          :style="{
            transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
          }"
          class="mt-2 mx-2 transition-transform"
        />
      </span>
    </CollapsibleTrigger>
    <CollapsibleContent class="content overflow-hidden">
      <slot></slot>
    </CollapsibleContent>
  </CollapsibleRoot>
</template>

<style scoped>
.content[data-state="open"] {
  animation: slideDown 600ms ease-out;
}

.content[data-state="closed"] {
  animation: slideUp 600ms ease-in-out;
}

@keyframes slideDown {
  from {
    height: 0;
  }

  to {
    height: var(--radix-collapsible-content-height);
  }
}

@keyframes slideUp {
  from {
    height: var(--radix-collapsible-content-height);
  }

  to {
    height: 0;
  }
}
</style>
