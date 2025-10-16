<script setup lang="ts">
import { computed } from "vue";

const props = defineProps<{
  radius: number;
  progress: number;
  stroke: number;
  bg_class: string;
  stroke_class: string;
  stroke_inset: number;
  stroke_outline_class: string;
}>();

const normalized_radius = computed(() => props.radius - props.stroke_inset);
const circumference = computed(() => normalized_radius.value * 2 * Math.PI);
const stroke_dashoffset = computed(
  () => circumference.value - (props.progress / 100) * circumference.value
);
</script>

<template>
  <svg class="-rotate-90" :height="radius * 2" :width="radius * 2">
    <circle
      class="circle-bg"
      :class="bg_class"
      :r="radius"
      :cx="radius"
      :cy="radius"
    />
    <circle
      :class="stroke_outline_class"
      fill="transparent"
      :stroke-width="stroke"
      :r="normalized_radius"
      :cx="radius"
      :cy="radius"
    />
    <circle
      class="circle-visible-stroke"
      :class="stroke_class"
      fill="transparent"
      :stroke-dasharray="`${circumference} ${circumference}`"
      :style="{ strokeDashoffset: stroke_dashoffset }"
      :stroke-width="stroke"
      :r="normalized_radius"
      :cx="radius"
      :cy="radius"
    />
  </svg>
</template>

<style scoped>
.circle-visible-stroke {
  transition: 1s stroke-dashoffset ease-in-out;
  /*
  transform: scale(0.9);
  */
  transform-origin: 50% 50%;
}
</style>
