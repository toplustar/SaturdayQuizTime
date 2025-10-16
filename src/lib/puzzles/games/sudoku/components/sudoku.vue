<script setup lang="ts">
import { useActor } from "@xstate/vue";
import { computed, provide, ref } from "vue";
import {
  Puzzle,
  type PuzzleProps,
  type PuzzlePropsModule,
} from "~/lib/puzzles/components/puzzle";
import { use_puzzle } from "~/lib/puzzles/composables/use_puzzle";
import { use_shortcuts } from "~/lib/puzzles/composables/use_shortcuts";
import { duration_to_text } from "~/lib/puzzles/utils/duration_to_text";
import { format_share_text } from "~/lib/puzzles/utils/format_share_text";
import { fire_confetti } from "../../../confetti";
import { INPUT_NUMBERS } from "../constants";
import { sudoku_context_key } from "../context";
import { sudoku_machine } from "../machine";
import { sudoku_client_module } from "../modules/client";
import type { Cell as CellType, Coords } from "../types";
import Actions from "./actions.vue";
import Cell from "./cell.vue";
import NumbersInput from "./numbers_input.vue";

const THREE_MINUTES_IN_MS = 3 * 60 * 1000;

const props = defineProps<
  PuzzleProps & {
    module: PuzzlePropsModule<typeof sudoku_client_module>;
  }
>();

const puzzle = use_puzzle({
  module: sudoku_client_module,
  props,
  pausable: true,
  idle_timeout_ms: THREE_MINUTES_IN_MS,
  create_game_machine: ({ persist_game_state }) => {
    const machine = useActor(sudoku_machine, {
      inspect: persist_game_state(),
      input: {
        sudoku: props.module.data,
        difficulty: props.module.extra_data.difficulty,
      },
    });

    return {
      machine,
      get_end_game_props: ({ seconds }) => ({
        edition: props.edition,
        seconds,
        difficulty: props.module.extra_data.difficulty,
        hints_taken: !!machine.snapshot.value.context.cells
          .flat()
          .find((cell) => !cell.given && cell.revealed),
      }),
    };
  },
});

const { snapshot, send } = puzzle.game_machine;

const hints_taken = computed(() => {
  const cells = snapshot.value.context.cells;
  return !!cells.flat().find((cell) => !cell.given && cell.revealed);
});

const selected_cell_value = computed(() => {
  const { selected_cell } = snapshot.value.context;
  if (!selected_cell) {
    return null;
  }
  const cell = snapshot.value.context.cells[selected_cell.y][selected_cell.x];
  return cell.value;
});

const cells_by_blocks = computed(() => {
  const { cells } = snapshot.value.context;

  const blocks: Array<Array<CellType & { coords: Coords }>> = [];

  for (let y = 0; y < cells.length; y++) {
    const row = cells[y];
    for (let x = 0; x < row.length; x++) {
      const cell = { ...row[x], coords: { y, x } };

      const index = Math.floor(y / 3) * 3 + Math.floor(x / 3);
      if (!blocks[index]) {
        blocks[index] = [cell];
      } else {
        blocks[index].push(cell);
      }
    }
  }

  return blocks;
});

const send_if: typeof send = (event) => {
  if (snapshot.value.can(event)) {
    send(event);
  }
};

const input_number = (value: number) => {
  send_if({
    type: "inputNumber",
    value,
    notify_end: () => {
      puzzle.machine.send({ type: "end" });
      fire_confetti();
    },
  });
};

const grid_ref = ref<HTMLDivElement | null>(null);

use_shortcuts(
  {
    ...Object.fromEntries(
      INPUT_NUMBERS.map((key) => [key.toString(), () => input_number(key)])
    ),
    ...Object.fromEntries(
      ["Backspace", "Delete"].map((key) => [
        key,
        () => send_if({ type: "clearCell" }),
      ])
    ),
    ...Object.fromEntries(
      (["up", "down", "left", "right"] as const).map((direction) => [
        `arrow${direction}`,
        () => send_if({ type: "moveCell", direction }),
      ])
    ),
    " ": () => send_if({ type: "toggleInputMode" }),
    ctrl_z: () => send({ type: "undo" }),
    command_z: () => send({ type: "undo" }),
  },
  { container: grid_ref }
);

provide(sudoku_context_key, puzzle.game_machine);

const end_panel_title = computed(
  () => `You solved the sudoku in ${duration_to_text(puzzle.seconds.value)}`
);
</script>

<template>
  <Puzzle v-bind="{ puzzle }">
    <template #help>
      <slot name="help" />
    </template>
    <template #disclaimer>
      <slot name="disclaimer" />
    </template>
    <template #meta>
      <Puzzle.EndPanel
        :title="end_panel_title"
        :message="module.ui.title"
        :share_text="
          format_share_text(
            {
              edition,
              metadata: module.metadata,
              hints: hints_taken,
            },
            ['⏱️', puzzle.time.value]
          )
        "
        :stats="[{ label: 'Time', value: puzzle.time.value }]"
      >
      </Puzzle.EndPanel>

      <Puzzle.Header>
        <template #left>
          <span class="font-subheading text-sm capitalize">
            {{ module.extra_data.difficulty }}
          </span>
        </template>
        <template v-if="!puzzle.machine.snapshot.value.context.ended" #right>
          <Actions />
        </template>
      </Puzzle.Header>
    </template>

    <template #content>
      <div class="flex-1 flex items-center justify-center">
        <div
          class="flex flex-col items-center justify-between flex-1 max-lg:h-full gap-6 lg:grid grid-cols-1 lg:grid-cols-6 lg:max-w-4xl lg:gap-10"
        >
          <div
            class="grow flex items-center pb-0 p-2 lg:pb-2 md-mb:px-8 sm-mb:px-12 lg:contents"
          >
            <div
              ref="grid_ref"
              class="lg:col-span-4 grid grid-cols-3 gap-[3px] w-full bg-black dark:bg-theme-beige/80 border-[3px] border-transparent rounded-lg md:max-w-xl aspect-square overflow-hidden"
            >
              <div
                v-for="(block, i) in cells_by_blocks"
                :key="i"
                class="grid grid-cols-3 gap-[2px] bg-[#b1a3f7] dark:bg-black"
              >
                <Cell
                  v-for="(cell, j) in block"
                  :key="j"
                  :cell
                  :selected_cell="snapshot.context.selected_cell"
                  :related_cells="snapshot.context.related_cells"
                  :value_of_selected_cell="selected_cell_value"
                  @select_cell="
                    (coords) => send({ type: 'selectCell', coords })
                  "
                />
              </div>
            </div>
          </div>
          <div
            class="shrink-0 w-full max-lg:max-w-md lg:flex lg:items-center lg:justify-center lg:col-span-2"
          >
            <fieldset
              :disabled="snapshot.context.ended"
              class="bg-background-alt pt-4 pb-safe-offset-4 px-4 rounded-t-3xl lg:rounded-b-3xl z-10 w-full mx-auto disabled:opacity-50"
            >
              <NumbersInput
                :number_counts="snapshot.context.number_counts"
                :current_mode="snapshot.context.input_mode"
                :can_undo="snapshot.can({ type: 'undo' })"
                @input_number="input_number"
                @clear_cell="() => send({ type: 'clearCell' })"
                @toggle_mode="() => send({ type: 'toggleInputMode' })"
                @undo="() => send({ type: 'undo' })"
              />
            </fieldset>
          </div>
        </div>
      </div>
    </template>
  </Puzzle>
</template>
