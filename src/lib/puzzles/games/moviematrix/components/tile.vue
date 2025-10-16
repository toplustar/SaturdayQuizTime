<script setup lang="ts">
import { computed, ref } from "vue";
import { compose_animations } from "~/lib/puzzles/animations";
import Dnd, {
  apply_transform,
  remove_transform,
  sleep,
} from "~/lib/puzzles/components/dnd.vue";
import {
  use_draggable,
  use_droppable,
} from "~/lib/puzzles/composables/use_dnd";
import { DURATION } from "../constants";
import type { Cell, Coords, Grid, GridSettings, Movie, Side } from "../types";
import { get_sides, is_row_complete, side_to_movie_key } from "../utils";

const props = defineProps<{
  cell: Cell;
  coords: Coords;
  grid: Grid;
  movies: Array<Movie>;
  ended: boolean;
  grid_settings: GridSettings;
}>();

const emit = defineEmits<{
  swap: [payload: { from: Coords; to: Coords }];
  drag_start: [];
  drag_end: [];
}>();

const sides = computed(() => {
  const sides = get_sides(props.coords);
  return Object.fromEntries(
    sides.map((side) => [side, is_row_complete(side, props.grid)])
  ) as Partial<Record<Side, boolean>>;
});

const font_size = computed(() => {
  const lengths = props.cell.label.split(" ").map((w) => w.length);
  if (lengths.some((l) => l >= 10)) {
    return "long";
  }
  if (lengths.some((l) => l > 7) || props.cell.label.length > 20) {
    return "medium";
  }
  return "normal";
});

const el = ref<HTMLElement | null>(null);

const disabled = () => props.ended || props.cell.revealed;

const { hovered, clickable } = use_droppable<Coords>(el, {
  disabled,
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
    emit("swap", { from: props.coords, to: data });
  },
});
const { dragged, clicked } = use_draggable<Coords>(el, {
  disabled,
  data: () => props.coords,
  on_drag_start: () => {
    emit("drag_start");
  },
  on_drag_end: () => {
    emit("drag_end");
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
  <Dnd
    :label="`${cell.label}${cell.revealed ? '(revealed)' : ''}`"
    :active
    :disabled="disabled()"
    class="rounded-md select-none"
    @mounted="(element) => (el = element)"
  >
    <div
      :class="[
        'relative aspect-square transition duration-300 motion-reduce:transition-none ease-in-out',
        active && 'scale-95 motion-reduce:scale-100',
      ]"
    >
      <div
        :class="[
          'flippable aspect-[1/1] relative transition-transform duration-500',
          cell.revealed && '[transform:rotateX(-180deg)]',
        ]"
      >
        <div
          :class="[
            'flippable__face [direction:ltr] flex items-center justify-center text-xl rounded-md p-1 relative transition duration-150',
            cell.status === 'incorrect'
              ? 'bg-theme-gold text-utility-black'
              : 'bg-background-alt text-foreground dark:bg-foreground dark:text-background',
            (clickable || hovered) &&
              'outline-2 outline-dashed outline-foreground bg-opacity-30 dark:bg-opacity-70 -outline-offset-1',
          ]"
        >
          <h2
            :class="[
              'uppercase font-subheading text-center break-words w-full',
              {
                long: 'text-[0.65rem]',
                medium: 'text-[0.75rem]',
                normal: 'text-[0.9rem]',
              }[font_size],
            ]"
          >
            {{ cell.label }}
          </h2>
        </div>
        <div
          class="flippable__face [direction:ltr] flex items-center justify-center text-xl rounded-md p-1 relative bg-foreground text-background dark:bg-background-alt dark:text-foreground [transform:rotateX(180deg)]"
        >
          <h2
            :class="[
              'uppercase font-subheading text-center break-words w-full',
              {
                long: 'text-[0.65rem]',
                medium: 'text-[0.75rem]',
                normal: 'text-[0.9rem]',
              }[font_size],
            ]"
          >
            {{ cell.label }}
          </h2>

          <template
            v-for="[side, correct] in Object.entries(sides)"
            :key="side"
          >
            <Transition
              v-bind="compose_animations(['base', 'fade', 'delayed'])"
            >
              <div
                v-if="correct || ended"
                :style="{
                  '--accent-color': `var(--color-theme-${movies.find((m) => m.key === side_to_movie_key(side as Side, grid_settings))!.color})`,
                }"
                class="bg-accent absolute flex justify-center items-center rounded-full size-3.5 border-foreground dark:border-background border-2"
                :class="
                  {
                    top: 'top-0 left-1/2 -translate-y-1/2 -translate-x-1/2',
                    right: 'right-0 top-1/2 -translate-y-1/2 translate-x-1/2',
                    bottom:
                      'bottom-0 left-1/2 translate-y-1/2 -translate-x-1/2',
                    left: 'left-0 top-1/2 -translate-y-1/2 -translate-x-1/2',
                  }[side as Side]
                "
              ></div>
            </Transition>
          </template>
        </div>
      </div>
    </div>
  </Dnd>
</template>
