<script setup lang="ts">
import { inject, nextTick, ref, watch } from "vue";
import { md_to_html } from "~/lib/core/markdown";
import { compose_animations } from "~/lib/puzzles/animations";
import CloseIcon from "~icons/sqt/close";
import ListBulletsIcon from "~icons/sqt/list_bullets";
import Trigger from "../../../../components/trigger.vue";
import { use_clue_status } from "../../composables/use_clue_status";
import { CELL_SIZE } from "../../constants";
import { crossword_context_key } from "../../context";
import type { Axis, Cell as CellType } from "../../types";
import { scroll_to_clue } from "../../utils/scroll_to_clue";
import { traverse } from "../../utils/traverse";
import PlayableCell from "../cells/playable.vue";

const { snapshot, send } = inject(crossword_context_key)!;

const open = ref(false);
const buttons_ref = ref<Array<HTMLButtonElement>>([]);
const list_ref = ref<HTMLDivElement | null>(null);

const { get_status } = use_clue_status({
  get_context: () => snapshot.value.context,
});

watch(open, async (open) => {
  if (!open) {
    return;
  }
  await nextTick();
  await nextTick();
  scroll_to_clue({
    behavior: "instant",
    focus: true,
    parent: list_ref.value,
    children: buttons_ref.value,
  });
});

const get_cells = (axis: Axis, index: number) => {
  const cells: Array<{
    cell: Extract<CellType, { playable: true }>;
    x: number;
    y: number;
  }> = [];
  traverse(snapshot.value.context.cells, ({ cell, x, y }) => {
    if (cell.playable && cell.words[axis] === index) {
      cells.push({ cell, x, y });
    }
  });
  return cells;
};

const DIRECTIONS = [
  {
    direction: "across",
    label: "Across",
    axis: "x",
  },
  {
    direction: "down",
    label: "Down",
    axis: "y",
  },
] as const;
</script>

<template>
  <Trigger
    :label="open ? 'Close clues list' : 'View clues'"
    @click="open = !open"
  >
    <CloseIcon v-if="open" />
    <ListBulletsIcon v-else />
  </Trigger>
  <Transition
    v-bind="
      compose_animations(['base', 'fade'], {
        enter: 'duration-150',
        leave: 'duration-150',
      })
    "
  >
    <div
      v-if="open"
      ref="list_ref"
      class="grid grid-cols-1 focus:outline-none w-full fixed inset-0 top-10 bottom-[14rem] z-40 bg-background pb-2 lg:hidden overflow-y-auto"
    >
      <template
        v-for="{ direction, label, axis } in DIRECTIONS"
        :key="direction"
      >
        <h2 class="font-heading text-2xl font-medium p-4">{{ label }}</h2>
        <div class="grid grid-cols-1">
          <button
            v-for="clue in snapshot.context.clues[direction]"
            :key="clue.index"
            ref="buttons_ref"
            :class="[
              'flex gap-2 p-2 group transition-colors',
              'data-[status=current]:bg-foreground/20',
              'data-[status=none]:hover:bg-foreground/10',
            ]"
            :data-status="
              get_status({ axis, index: clue.index, related: false })
            "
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
            <div
              :class="[
                'aspect-square font-heading shrink-0 w-6 h-6 font-bold text-lg flex items-center justify-center rounded-full leading-none',
                'bg-foreground text-background transition-colors',
              ]"
            >
              {{ clue.index }}
            </div>
            <div>
              <div class="text-left text-lg" v-html="md_to_html(clue.clue)" />
              <svg
                class="bg-white select-none max-h-8 mt-2 w-full max-w-min"
                preserveAspectRatio="xMidYMin meet"
                :viewBox="`1 1 ${get_cells(axis, clue.index).length * CELL_SIZE} ${CELL_SIZE}`"
                xmlns="http://www.w3.org/2000/svg"
              >
                <PlayableCell
                  v-for="({ cell, x, y }, i) in get_cells(axis, clue.index)"
                  :key="i"
                  :cell
                  :x="{
                    display: i,
                    data: x,
                  }"
                  :y="{
                    display: 0,
                    data: y,
                  }"
                  simple
                  @click="
                    (e) => {
                      e.stopPropagation();
                    }
                  "
                />
              </svg>
            </div>
          </button>
        </div>
      </template>
    </div>
  </Transition>
</template>
