<script setup lang="ts">
import mapboxgl from "mapbox-gl";
import { ref, watch } from "vue";
import type { Coordinates } from "../types";
import Marker from "./marker.vue";

const props = defineProps<{
  map: mapboxgl.Map;
  coordinates: Coordinates | null;
}>();

defineEmits<{
  click: [];
}>();

const el = ref<HTMLElement | null>(null);
const marker = ref<mapboxgl.Marker | null>(null);

watch(
  () => props.map,
  (map) => {
    const _marker = new mapboxgl.Marker(el.value!);
    marker.value = _marker;
    _marker.setLngLat([0, 0]).addTo(map);
  }
);

watch(
  () => props.coordinates,
  (coordinates) => {
    if (coordinates) {
      marker.value?.setLngLat(coordinates);
    }
  }
);
</script>

<template>
  <button
    v-show="coordinates"
    ref="el"
    class="z-[3]"
    @click="
      (e) => {
        e.stopPropagation();
        $emit('click');
      }
    "
  >
    <Marker />
  </button>
</template>
