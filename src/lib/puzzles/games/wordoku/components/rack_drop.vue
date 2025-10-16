<script setup lang="ts">
import { useTemplateRef } from "vue";
import type { EventFrom } from "xstate";
import { use_droppable } from "../../../composables/use_dnd";
import type { wordoku_machine } from "../machine";
import type { OnDropData } from "../types";

const props = defineProps<{
  send: (event: EventFrom<typeof wordoku_machine>) => void;
}>();

const emit = defineEmits<{
  hide: [];
}>();

const el = useTemplateRef("el");

const { hovered } = use_droppable<OnDropData>(el, {
  on_drop: async ({ data }) => {
    if (data.type === "deck" || !data.piece) {
      // This should never happen
      return;
    }

    emit("hide");
    props.send({ type: "dropTileOnDeckDroppable", id: data.piece.id });
  },
});
</script>

<template>
  <button
    ref="el"
    :class="[
      'z-10 cursor-pointer disabled:cursor-not-allowed',
      'transition duration-300 absolute inset-0 flex items-center justify-center rounded-md border-2 border-dashed border-utility-white/40 scale-[1.02]',
      hovered ? 'bg-theme-purple/75' : 'bg-utility-black/95',
    ]"
  ></button>
</template>
