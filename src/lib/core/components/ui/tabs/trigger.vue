<script setup lang="ts">
import { TabsTrigger } from "radix-vue";

defineProps<{
  value: string;
}>();
</script>

<template>
  <TabsTrigger
    :value
    class="py-1 data-[active=true]:bg-foreground data-[active=true]:text-background w-full rounded-full data-[active=true]:font-bold"
  >
    <slot />
  </TabsTrigger>
</template>
