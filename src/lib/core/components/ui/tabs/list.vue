<script setup lang="ts">
import { TabsList } from "radix-vue";

defineProps<{
  label: string;
}>();
</script>

<template>
  <TabsList
    :aria-label="label"
    class="rounded-full border-2 border-foreground p-0.5"
  >
    <slot />
  </TabsList>
</template>
