<script setup lang="ts">
import { Slot } from "radix-vue";
import ChevronIcon from "~icons/sqt/chevron";

withDefaults(defineProps<{ label: string; chevron?: boolean }>(), {
  chevron: false,
});
</script>

<template>
  <button
    class="transition-opacity hover:opacity-75 rounded-full text-sm sm:text-base lg:p-1 flex items-center"
  >
    <Slot class="size-6 lg:hidden">
      <slot />
    </Slot>
    <span class="max-lg:sr-only">{{ label }}</span>
    <ChevronIcon
      aria-hidden="true"
      :data-chevron="JSON.stringify(chevron)"
      class="hidden lg:data-[chevron=true]:block size-2.5 ml-0.5 -mr-1"
    />
  </button>
</template>
