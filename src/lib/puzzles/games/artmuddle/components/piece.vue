<script setup lang="ts">
import { computed, ref } from "vue";
import Dnd, {
  apply_transform,
  remove_transform,
  sleep,
} from "../../../components/dnd.vue";
import { use_draggable, use_droppable } from "../../../composables/use_dnd";

const props = defineProps<{
  col: number;
  row: number;
  image: string;
  ended: boolean;
  index: number;
}>();

const emit = defineEmits<{
  swap: [payload: { from: number; to: number }];
}>();

const el = ref<HTMLElement | null>(null);
const DURATION = 300;

interface Data {
  index: number;
}

const { hovered } = use_droppable<Data>(el, {
  disabled: () => props.ended,
  on_drop: async ({
    data,
    draggable_el,
    position,
    disable_all,
    enable_all,
    motion_reduced,
  }) => {
    if (!motion_reduced) {
      disable_all();
      const from_rect = el.value!.getBoundingClientRect();
      const to_rect = draggable_el.getBoundingClientRect();

      apply_transform(draggable_el, {
        translate_x: `${from_rect.left - to_rect.left}px`,
        translate_y: `${from_rect.top - to_rect.top}px`,
        duration: `${DURATION}ms`,
      });
      apply_transform(el.value!, {
        translate_x: `${to_rect.left - (from_rect.left + position.x)}px`,
        translate_y: `${to_rect.top - (from_rect.top + position.y)}px`,
        duration: `${DURATION}ms`,
      });

      await sleep(DURATION);

      remove_transform(draggable_el);
      remove_transform(el.value!);

      enable_all();
    }
    emit("swap", { from: props.index, to: data.index });
  },
});
const { dragged, clicked } = use_draggable<Data>(el, {
  disabled: () => props.ended,
  data: { index: props.index },
  on_swap_failed: async ({
    position,
    disable_all,
    enable_all,
    motion_reduced,
  }) => {
    if (motion_reduced) {
      return;
    }

    disable_all();

    apply_transform(el.value!, {
      translate_x: `${-position.x}px`,
      translate_y: `${-position.y}px`,
      duration: `${DURATION}ms`,
    });

    await sleep(DURATION);

    remove_transform(el.value!);

    enable_all();
  },
});
const active = computed(() => dragged.value || clicked.value);
</script>

<template>
  <Dnd
    label="Swap card"
    :active
    :disabled="ended"
    @mounted="(element) => (el = element)"
  >
    <div
      :class="[
        'relative aspect-square border-background transition duration-300 motion-reduce:transition-none',
        ended ? 'border-0' : 'border',
        hovered && 'opacity-20',
        active && 'scale-105 motion-reduce:scale-100',
      ]"
    >
      <div
        :style="{
          backgroundImage: `url(${image})`,
          '--row': `${row}`,
          '--col': `${col}`,
        }"
        :class="[
          'tile-bg absolute inset-0 transition-[border-radius] motion-reduce:transition-none',
          !ended && 'rounded-sm',
        ]"
      />
    </div>
  </Dnd>
</template>

<style scoped>
.tile-bg {
  --row: 0;
  --col: 0;
  background-size: 500%;
  position: absolute;
  background-repeat: no-repeat;
  background-position-x: calc(25% * calc(var(--col) - 1));
  background-position-y: calc(25% * calc(var(--row) - 1));
}
</style>
