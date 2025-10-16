<script setup lang="ts">
defineProps<{
  stats: Array<{ label: string; value: string }>;
}>();
</script>
<template>
  <div class="flex justify-center gap-2">
    <div
      v-for="item in stats"
      :key="item.label"
      class="text-center min-w-[5rem]"
    >
      <p class="text-sm uppercase font-subheading">{{ item.label }}</p>
      <p class="mt-1 font-subheading text-2xl">{{ item.value }}</p>
    </div>
  </div>
</template>
