<script setup lang="ts">
import { computed, ref } from "vue";
import type { EventFrom } from "xstate";
import Dnd, {
  apply_transform,
  remove_transform,
  sleep,
} from "../../../components/dnd.vue";
import { use_draggable, use_droppable } from "../../../composables/use_dnd";
import type { wordoku_machine } from "../machine";
import type { OnDropData, Piece } from "../types";
import Card from "./card.vue";

const props = defineProps<{
  piece: Piece;
  index: number;
  disabled: boolean;
  send: (event: EventFrom<typeof wordoku_machine>) => void;
  notify_end: () => void;
}>();

const el = ref<HTMLElement | null>(null);
const DURATION = 300;

const { hovered, clickable } = use_droppable<OnDropData>(el, {
  disabled: () => props.disabled,
  on_drop: async ({
    data,
    draggable_el,
    position,
    disable_all,
    enable_all,
    motion_reduced,
  }) => {
    // A swap with an empty piece can occur when using clicks
    if (data.type === "piece" && data.piece) {
      // This should never happen
      return;
    }

    if (!motion_reduced) {
      disable_all();
      const from_rect = el.value!.getBoundingClientRect();
      const to_rect = draggable_el.getBoundingClientRect();

      apply_transform(el.value!, {
        translate_x: `${to_rect.left - (from_rect.left + position.x)}px`,
        translate_y: `${to_rect.top - (from_rect.top + position.y)}px`,
        duration: `${DURATION}ms`,
      });
      if (data.type === "deck") {
        apply_transform(draggable_el, {
          translate_x: `${from_rect.left - to_rect.left}px`,
          translate_y: `${from_rect.top - to_rect.top}px`,
          duration: `${DURATION}ms`,
        });
      }
      await sleep(DURATION);

      remove_transform(draggable_el);
      remove_transform(el.value!);
      enable_all();
    }

    if (data.type === "deck") {
      props.send({
        type: "swapDeck",
        from_id: props.piece.id,
        to_id: data.piece.id,
      });
    } else if (data.type === "piece") {
      props.send({
        type: "playDeckPiece",
        index: data.index,
        word_index: data.word_index,
        id: props.piece.id,
        notify_end: props.notify_end,
      });
    }
  },
});
const { dragged, clicked } = use_draggable<OnDropData>(el, {
  disabled: () => props.disabled,
  data: {
    type: "deck",
    index: props.index,
    piece: props.piece,
  },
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
  <!-- TODO: better label -->
  <Dnd
    label="Swap card"
    :active
    class="tile-rack__tile"
    :disabled
    @mounted="(element) => (el = element)"
  >
    <Card
      :letter="props.piece.letter"
      :class="[
        'z-10 bg-background text-foreground',
        hovered && 'opacity-50',
        active && 'scale-90 motion-reduce:scale-100',
        clickable && 'ring-1 ring-theme-purple',
      ]"
    />
  </Dnd>
</template>

<style scoped>
.tile-rack__tile {
  width: calc(
    (100% / var(--columns)) - var(--gap) + (var(--gap) / var(--columns))
  );
}
</style>
