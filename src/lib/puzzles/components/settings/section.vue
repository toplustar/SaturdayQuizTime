<script setup lang="ts">
defineProps<{
  title: string;
}>();
</script>

<template>
  <div class="grid grid-cols-1 gap-2 self-start">
    <h3 class="font-heading">{{ title }}</h3>
    <slot />
  </div>
</template>
