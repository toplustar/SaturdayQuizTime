<script setup lang="ts">
import mapboxgl from "mapbox-gl";
import { ref, watch } from "vue";
import QuizmasterflashIcon from "~icons/sqt/quizmasterflash";
import type { Coordinates } from "../types";

const props = defineProps<{
  map: mapboxgl.Map;
  coordinates: Coordinates;
}>();

defineEmits<{
  click: [];
}>();

const el = ref<HTMLElement | null>(null);

watch(
  () => props.map,
  (map) => {
    new mapboxgl.Marker(el.value!).setLngLat(props.coordinates).addTo(map);
  }
);
</script>

<template>
  <button
    ref="el"
    class="z-[2]"
    @click="
      (e) => {
        e.stopPropagation();
        $emit('click');
      }
    "
  >
    <QuizmasterflashIcon
      class="w-12 h-12 rounded-full border-3 border-utility-black"
    />
  </button>
</template>
