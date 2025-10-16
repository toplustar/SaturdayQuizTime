import mapboxgl from "mapbox-gl";
import { computed, onUnmounted, ref, watch } from "vue";

export const use_map = ({
  options,
  on_init: onInit,
}: {
  options: Omit<
    Required<ConstructorParameters<typeof mapboxgl.Map>>[0],
    "container"
  >;
  on_init: (map: mapboxgl.Map) => void;
}) => {
  const map_ref = ref<HTMLElement | null>(null);
  const map = ref<mapboxgl.Map | null>(null);
  const zoom = ref(options.zoom ?? 0);

  watch(map_ref, (container) => {
    if (!container) {
      return;
    }

    const _map = new mapboxgl.Map({ container, ...options });
    map.value = _map;
    onInit(_map);
    _map.on("zoom", () => {
      zoom.value = _map!.getZoom();
    });
  });

  onUnmounted(() => {
    map.value?.remove();
  });

  return {
    map: computed<mapboxgl.Map>(() => map.value as unknown as mapboxgl.Map),
    mapRef: map_ref,
    zoom: computed(() => zoom.value),
  };
};
