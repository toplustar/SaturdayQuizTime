<script setup lang="ts">
import mapboxgl, { type EasingOptions } from "mapbox-gl";
import { ref, watch } from "vue";
import { is_equal } from "~/lib/core/lodash";
import type { Clue, Coordinates } from "../types";
import Marker from "./marker.vue";

const ANIMATION_OPTIONS: EasingOptions = {
  // https://docs.mapbox.com/mapbox-gl-js/example/camera-animation/
  easing: (t) => 1 - Math.pow(1 - t, 5),
  duration: 2000,
};
const REVEAL_PADDING = 100;

const props = defineProps<{
  map: mapboxgl.Map;
  clues: Array<Clue>;
  solution_coordinates: Coordinates;
}>();

const zomm_on_point = (coordinates: Coordinates) => {
  props.map.flyTo({
    ...ANIMATION_OPTIONS,
    padding: 100,
    center: coordinates,
    zoom: Math.min(props.map.getMaxZoom(), props.map.getZoom() + 2),
  });
};

const is_last_clue = (index: number) => index === props.clues.length - 1;

const els = ref<Array<HTMLElement>>([]);
const markers = ref<Map<number, boolean>>(new Map());

watch([() => props.map, () => props.clues], ([map, clues]) => {
  if (!map) {
    return;
  }
  for (let i = 0; i < clues.length; i++) {
    const clue = clues[i];

    // Marker already created
    if (markers.value.has(i)) {
      continue;
    }

    // Marker can't be created yet
    if (!(clue.revealed && clue.coordinates)) {
      continue;
    }

    new mapboxgl.Marker(els.value[i]).setLngLat(clue.coordinates).addTo(map);
    markers.value.set(i, true);

    if (!is_last_clue(i)) {
      zomm_on_point(clue.coordinates);
      continue;
    }

    const coordinates = [clue.coordinates, props.solution_coordinates] as const;
    if (is_equal(...coordinates)) {
      zomm_on_point(clue.coordinates);
      continue;
    }

    const add_line = () => {
      map.addLayer({
        id: `line-clues-${i}-${i - 1}`,
        type: "line",
        source: {
          type: "geojson",
          data: {
            type: "Feature",
            properties: {},
            geometry: {
              type: "LineString",
              coordinates: [...coordinates],
            },
          },
        },
        layout: {
          "line-join": "round",
          "line-cap": "round",
        },
        paint: {
          "line-color": "#000",
          "line-width": 2,
          "line-dasharray": [2, 2],
        },
      });
    };

    if (map.loaded()) {
      add_line();
    } else {
      map.on("load", () => {
        add_line();
      });
    }

    map.fitBounds(new mapboxgl.LngLatBounds(...coordinates), {
      ...ANIMATION_OPTIONS,
      padding: REVEAL_PADDING,
    });
  }
});
</script>

<template>
  <button
    v-for="(clue, index) in clues"
    v-show="
      is_last_clue(index)
        ? clue.coordinates && !is_equal(clue.coordinates, solution_coordinates)
        : clue.coordinates
    "
    :key="index"
    ref="els"
    :disabled="!clue.coordinates"
    :aria-disabled="!clue.coordinates"
    class="z-[1]"
    @click="
      (e) => {
        e.stopPropagation();
        zomm_on_point(clue.coordinates!);
      }
    "
  >
    <Marker>
      {{ index + 1 }}
    </Marker>
  </button>
</template>
