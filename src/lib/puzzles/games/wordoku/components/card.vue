<script setup lang="ts">
defineProps<{
  letter: string;
}>();
</script>

<template>
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 100 100"
    class="select-none w-full rounded transition duration-300"
  >
    <text
      x="50%"
      y="60%"
      dominant-baseline="middle"
      text-anchor="middle"
      font-size="70"
      class="fill-current font-puzzle-medium uppercase"
    >
      {{ letter }}
    </text>
    <slot />
  </svg>
</template>
