<script setup lang="ts">
import {
  CollapsibleContent,
  CollapsibleRoot,
  CollapsibleTrigger,
} from "radix-vue";
import { ref } from "vue";
import ChevronIcon from "~icons/sqt/chevron";
import type { PuzzleModuleMetadata } from "../../modules/helpers";

const open = ref(false);

// we cant use the last-child css selector because of astro islands
const { meta, is_last_chunk, is_last_child } = defineProps<{
  meta: PuzzleModuleMetadata;
  is_last_chunk: boolean;
  is_last_child: boolean;
}>();
const { title, accent } = meta;
</script>

<template>
  <CollapsibleRoot
    v-model:open="open"
    :style="{ '--accent-color': `var(--color-theme-${accent})` }"
    class="-mt-6 pb-8 bg-accent rounded-t-3xl h-min max-w-[456px] mx-auto w-full"
    :class="{
      'very-last': is_last_chunk && is_last_child,
      'last-child': is_last_child,
    }"
  >
    <CollapsibleTrigger class="w-full trigger group">
      <span class="p-4 gap-2 flex justify-between text-utility-black">
        <h2 class="mt-2 text-3xl lg:text-7x text-left font-heading">
          {{ title }}
        </h2>
        <ChevronIcon
          :style="{
            transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
          }"
          class="mt-4 mx-2 transition-transform"
        />
      </span>
    </CollapsibleTrigger>
    <CollapsibleContent class="content overflow-hidden">
      <slot />
    </CollapsibleContent>
  </CollapsibleRoot>
</template>

<style scoped>
.last-child {
  @apply lg:rounded-3xl lg:pb-4;
}

.very-last {
  @apply rounded-b-3xl pb-4;
}

.content[data-state="open"] {
  animation: slideDown 300ms ease-out;
}

.content[data-state="closed"] {
  animation: slideUp 300ms ease-in-out;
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
