<script setup lang="ts">
import { useElementVisibility } from "@vueuse/core";
import { computed, inject, nextTick, ref, watch } from "vue";
import { md_to_html } from "~/lib/core/markdown";
import { use_clue_status } from "../composables/use_clue_status";
import { crossword_context_key } from "../context";
import { scroll_to_clue } from "../utils/scroll_to_clue";

const props = defineProps<{ direction: "across" | "down" }>();

const axis = computed(() => (props.direction === "across" ? "x" : "y"));

function capitalize(str: string) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

const { snapshot, send } = inject(crossword_context_key)!;

const { get_status } = use_clue_status({
  get_context: () => snapshot.value.context,
});

const is_word_complete = (index: number): boolean => {
  for (const row of snapshot.value.context.cells) {
    for (const cell of row) {
      if (!cell.playable) {
        continue;
      }
      if (cell.words[axis.value] !== index) {
        continue;
      }
      if (!cell.filled) {
        return false;
      }
    }
  }
  return true;
};

const buttons_ref = ref<Array<HTMLButtonElement>>([]);
const list_ref = ref<HTMLDivElement | null>(null);
const visible = useElementVisibility(list_ref);

watch(
  () => snapshot.value.context.selected_cell,
  async () => {
    // If selected cell if triggered in the mobile clues list, we prevent this watcher from running
    if (!visible.value) {
      return;
    }

    await nextTick();
    scroll_to_clue({
      behavior: "smooth",
      focus: false,
      parent: list_ref.value,
      children: buttons_ref.value,
    });
  },
  {
    immediate: true,
  }
);
</script>

<template>
  <div>
    <h2 class="font-heading text-xl mb-4">{{ capitalize(direction) }}</h2>
    <div
      ref="list_ref"
      class="grid grid-cols-1 overflow-y-auto max-h-[calc(100vh-7.75rem)]"
    >
      <button
        v-for="clue in snapshot.context.clues[direction]"
        :key="`${direction}-${clue.index}`"
        ref="buttons_ref"
        :class="[
          'table p-2 rounded-lg group transition-colors',
          'data-[status=current]:bg-theme-yellow data-[status=current]:text-accent-contrast',
          'data-[status=related]:bg-theme-yellow/20 data-[status=related]:hover:bg-theme-yellow/25',
          'data-[status=none]:hover:bg-foreground/10',
          '[&[data-complete=true][data-status]:not([data-status=current])]:opacity-25',
        ]"
        :data-clue-direction="direction"
        :data-clue-index="clue.index"
        :data-status="get_status({ axis, index: clue.index })"
        :data-complete="is_word_complete(clue.index)"
        @click="
          () => {
            if (
              !snapshot.can({
                type: 'set_axis',
                axis,
                word_index: clue.index,
              })
            ) {
              return;
            }

            send({
              type: 'set_axis',
              axis,
              word_index: clue.index,
              force: true,
            });
          }
        "
      >
        <div class="table-cell pr-2">
          <div
            :class="[
              'aspect-square font-heading w-6 font-bold text-base flex items-center justify-center rounded-full leading-none',
              'bg-foreground text-background transition-colors',
              'group-data-[status=current]:bg-accent-contrast group-data-[status=current]:text-accent-contrast-overlay',
            ]"
          >
            {{ clue.index }}
          </div>
        </div>
        <div
          class="text-left table-cell align-middle break-words"
          v-html="md_to_html(clue.clue)"
        />
      </button>
    </div>
  </div>
</template>
