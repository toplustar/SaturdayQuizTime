<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type { EventFrom } from "xstate";
import Dnd, {
  apply_transform,
  calculate_scale_factor,
  remove_transform,
  sleep,
} from "../../../components/dnd.vue";
import { use_draggable, use_droppable } from "../../../composables/use_dnd";
import type { wordoku_machine } from "../machine";
import type { OnDropData, Piece } from "../types";
import Card from "./card.vue";

const props = defineProps<{
  piece: Piece | null;
  ended: boolean;
  word_index: number;
  index: number;
  send: (event: EventFrom<typeof wordoku_machine>) => void;
  notify_end: () => void;
}>();

const emit = defineEmits<{
  show: [];
  hide: [];
}>();

const el = ref<HTMLElement | null>(null);
const DURATION = 300;

const disabled = computed(() => props.ended || props.piece?.type === "found");

// prevent tile getting double clicked while animation is playing and state hasn't updated
const was_clicked = ref(false);

const { hovered, clickable } = use_droppable<OnDropData>(el, {
  disabled: () => disabled.value,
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

      if (data.type === "deck" || data.piece) {
        apply_transform(draggable_el, {
          translate_x: `${from_rect.left - to_rect.left}px`,
          translate_y: `${from_rect.top - to_rect.top}px`,
          duration: `${DURATION}ms`,
          scale: calculate_scale_factor(to_rect, from_rect).toString(),
        });
      }
      if (props.piece) {
        apply_transform(el.value!, {
          translate_x: `${to_rect.left - (from_rect.left + position.x)}px`,
          translate_y: `${to_rect.top - (from_rect.top + position.y)}px`,
          duration: `${DURATION}ms`,
        });
      }

      await sleep(DURATION);

      remove_transform(draggable_el);
      remove_transform(el.value!);

      enable_all();
    }

    if (was_clicked.value) {
      return;
    }

    if (data.type === "deck") {
      if (props.piece) {
        // There's a piece on the board to swap out
        props.send({ type: "removePiece", id: props.piece.id });
        emit("hide");
      }
      props.send({
        type: "playDeckPiece",
        word_index: props.word_index,
        index: props.index,
        id: data.piece.id,
        notify_end: props.notify_end,
      });

      was_clicked.value = true;
    } else if (data.type === "piece") {
      const space_is_occupied = Boolean(props.piece);
      const is_incoming_piece = Boolean(data.piece);
      if (!space_is_occupied && !is_incoming_piece) {
        return;
      }

      emit("hide");
      was_clicked.value = true;

      const one_empty_space = is_incoming_piece !== space_is_occupied;
      if (one_empty_space) {
        const piece_to_move = is_incoming_piece ? data.piece! : props.piece!;

        const to = is_incoming_piece
          ? {
              word_index: props.word_index,
              index: props.index,
            }
          : {
              word_index: data.word_index,
              index: data.index,
            };

        props.send({
          type: "movePiece",
          id: piece_to_move.id,
          to,
        });

        return;
      }

      props.send({
        type: "swapPieces",
        notify_end: props.notify_end,
        from_id: props.piece!.id,
        to_id: data.piece!.id,
      });
    }
  },
});
const { dragged, clicked } = use_draggable<OnDropData>(el, {
  disabled: () => !props.piece || disabled.value,
  data: {
    type: "piece",
    piece: props.piece,
    word_index: props.word_index,
    index: props.index,
  },
  on_drag_start: () => {
    if (props.piece) {
      emit("show");
    }
  },
  on_drag_end: () => {
    if (props.piece) {
      emit("hide");
    }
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

const revealed = ref(false);
watch(
  () => props.piece,
  (piece) => {
    if (piece?.type === "found" && !revealed.value) {
      setTimeout(() => {
        revealed.value = true;
      }, 100);
    }
  },
  {
    deep: true,
    immediate: true,
  }
);
</script>

<template>
  <div
    :class="[
      piece
        ? 'flex w-full aspect-square bg-background/20 rounded select-none transition duration-300'
        : 'contents',
      clickable && 'ring-1 ring-theme-purple',
    ]"
  >
    <Dnd
      label="Swap card"
      :active
      :disabled
      class="size-full [&>div]:size-full"
      @mounted="(element) => (el = element)"
    >
      <div
        v-if="piece"
        :class="[
          'size-full relative flippable transition-transform duration-500',
          revealed && '[transform:rotateX(180deg)]',
        ]"
      >
        <Card
          :letter="piece.letter"
          :class="[
            'z-10 flippable__face',
            piece.type === 'valid'
              ? 'bg-theme-green text-black'
              : piece.type === 'invalid'
                ? 'bg-theme-red text-black'
                : 'bg-background text-foreground',
            hovered && 'opacity-50',
            active && 'scale-90 motion-reduce:scale-100',
          ]"
        />
        <Card
          :letter="piece.letter"
          class="z-10 flippable__face bg-theme-green text-black [transform:rotateX(180deg)]"
        />
      </div>
      <div
        v-else
        :class="[
          'w-full aspect-square bg-background/20 rounded select-none transition duration-300',
          hovered && 'bg-theme-purple',
          active && 'scale-90 motion-reduce:scale-100',
          clickable && 'ring-1 ring-theme-purple',
        ]"
      />
    </Dnd>
  </div>
</template>

<style scoped>
.flippable {
  transform-style: preserve-3d;
}
.flippable__face {
  backface-visibility: hidden;
  position: absolute;
  width: 100%;
  height: 100%;
}
</style>
