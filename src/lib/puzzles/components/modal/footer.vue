<script setup lang="ts">
defineProps<{ class?: string }>();
</script>

<template>
  <div class="flex space-x-2 justify-end mt-6" :class="$props.class">
    <slot />
  </div>
</template>
