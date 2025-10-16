<script setup lang="ts">
import { useActor } from "@xstate/vue";
import { computed, provide, ref, watch, type ComponentInstance } from "vue";
import {
  Puzzle,
  type PuzzleProps,
  type PuzzlePropsModule,
} from "~/lib/puzzles/components/puzzle";
import Settings from "~/lib/puzzles/components/settings/settings.vue";
import { use_puzzle } from "~/lib/puzzles/composables/use_puzzle";
import { duration_to_text } from "~/lib/puzzles/utils/duration_to_text";
import { use_shortcuts } from "../../../composables/use_shortcuts";
import { fire_confetti } from "../../../confetti";
import { use_settings } from "../composables/use_settings";
import { ALPHABET, CELL_SIZE } from "../constants";
import { crossword_context_key } from "../context";
import { crossword_machine } from "../machine";
import {
  crossword_client_module,
  crypticcrossword_client_module,
  minicrossword_client_module,
} from "../modules/client";
import Check from "./actions/check.vue";
import Clear from "./actions/clear.vue";
import DraftModeToggle from "./actions/draft_mode_toggle.vue";
import InfoAction from "./actions/info.vue";
import Reveal from "./actions/reveal.vue";
import Cell from "./cells/cell.vue";
import CluesList from "./clues_list.vue";
import CurrentClue from "./current_clue.vue";
import Footer from "./mobile/footer.vue";
import MobileActions from "./mobile/mobile_actions.vue";
import MobileCluesList from "./mobile/mobile_clues_list.vue";
import InvalidCompleteGridModal from "./modals/invalid_complete_grid.vue";

const THREE_MINUTES_IN_MS = 3 * 60 * 1000;

const props = defineProps<
  PuzzleProps & {
    module: PuzzlePropsModule<
      | typeof crossword_client_module
      | typeof crypticcrossword_client_module
      | typeof minicrossword_client_module
    >;
  }
>();

const settings = use_settings(props.module.name);

// Watch for autocheck setting changes
watch(
  () => settings.get().autocheck,
  (autocheckEnabled, previousValue) => {
    if (autocheckEnabled && previousValue === false) {
      // Send check grid event when autocheck is enabled
      send_if({
        type: "check",
        kind: "grid",
        notify_end: () => {
          puzzle.machine.send({ type: "end" });
          fire_confetti();
        },
      });
    }
  }
);

const puzzle = use_puzzle({
  module: {
    crossword: crossword_client_module,
    crypticcrossword: crypticcrossword_client_module,
    minicrossword: minicrossword_client_module,
  }[props.module.name],
  props,
  pausable: true,
  ...(props.module.name === "crypticcrossword"
    ? { idle_timeout_ms: THREE_MINUTES_IN_MS }
    : {}),
  create_game_machine: ({ persist_game_state }) => {
    const machine = useActor(crossword_machine, {
      inspect: persist_game_state(),
      input: { crossword: props.module.data, settings },
    });

    return {
      machine,
      get_end_game_props: ({ seconds }) => ({
        edition: props.edition,
        seconds,
        hints_taken: machine.snapshot.value.context.hints_used,
        grid_size: `${props.module.data.dimensions.width}x${props.module.data.dimensions.height}`,
      }),
    };
  },
});

provide(crossword_context_key, {
  ...puzzle.game_machine,
  module_name: props.module.name,
});

const { snapshot, send } = puzzle.game_machine;

const svg_ref = ref<SVGElement | null>(null);
const header_ref = ref<ComponentInstance<typeof Puzzle.Header> | null>(null);
const clues_list_ref = ref<ComponentInstance<typeof CluesList> | null>(null);

const send_if: typeof send = (event) => {
  if (snapshot.value.can(event)) {
    send(event);
  }
};

use_shortcuts(
  {
    ...Object.fromEntries(
      ALPHABET.map((key) => [
        key,
        () =>
          send_if({
            type: "set_cell_value",
            value: key,
            notify_end: () => {
              puzzle.machine.send({ type: "end" });
              fire_confetti();
            },
          }),
      ])
    ),
    ...Object.fromEntries(
      ["Backspace", "Delete"].map((key) => [
        key,
        () => send_if({ type: "clear_cell", kind: "prev" }),
      ])
    ),
    ...Object.fromEntries(
      (["up", "down", "left", "right"] as const).map((direction) => [
        `arrow${direction}`,
        () => send_if({ type: "move_selected_cell", direction }),
      ])
    ),
    " ": () => {
      const { spacebar } = settings.get();
      if (spacebar === "toggle_axis") {
        send_if({
          type: "select_cell",
          cell: snapshot.value.context.selected_cell,
        });
      } else if (spacebar === "clear_square") {
        send_if({
          type: "clear_cell",
          kind: "next",
        });
      } else {
        spacebar satisfies never;
      }
    },
    Tab: () => send_if({ type: "select_word", kind: "next" }),
    shift_Tab: () => send_if({ type: "select_word", kind: "prev" }),
    Alt_c: () => {
      if (!clues_list_ref.value) {
        return;
      }
      const buttons = [
        ...(clues_list_ref.value.$el as HTMLElement).querySelectorAll("button"),
      ];
      buttons.at(0)?.focus();
    },
    Alt_m: () => {
      if (!header_ref.value) {
        return;
      }
      const buttons = [
        ...(header_ref.value.$el as HTMLElement).querySelectorAll("button"),
      ];
      buttons.at(-1)?.focus();
    },
  },
  {
    container: svg_ref,
  }
);

const hints_taken = computed(() => snapshot.value.context.hints_used);

const share_text = computed(
  () =>
    `${props.module.name === "minicrossword" ? "The Mini" : "The Crossword"} #${props.edition}${
      hints_taken.value ? "*" : ""
    }\n\n⏱️ ${puzzle.time.value}`
);

const end_panel_title = computed(
  () =>
    `You solved ${props.module.name === "minicrossword" ? "The Mini" : "The Crossword"} in ${duration_to_text(puzzle.seconds.value)}`
);

// Type-safe access to extra_data with authors
const extra_data_with_authors = computed(() => {
  return props.module.extra_data as typeof props.module.extra_data & {
    authors?: Array<{ id: string; data: { name: string } }>;
  };
});
</script>

<template>
  <Puzzle
    v-bind="{ puzzle }"
    class="fixed inset-0"
    content_class="relative grow overflow-hidden"
  >
    <template #help>
      <slot name="help" />
    </template>
    <template #disclaimer>
      <slot name="disclaimer" />
    </template>
    <template #start-panel>
      <p v-if="module.data.intro" class="mt-5 font-subheading">
        {{ module.data.intro }}
      </p>
      <div class="mt-5 font-subheading text-sm space-y-1">
        <p v-if="extra_data_with_authors?.authors">
          By
          <template
            v-for="(author, index) in extra_data_with_authors.authors"
            :key="author.id"
          >
            <a
              :href="`/authors/${author.id}`"
              class="underline hover:no-underline"
              >{{ author.data.name }}</a
            ><template v-if="index < extra_data_with_authors.authors.length - 2"
              >, </template
            ><template
              v-else-if="index === extra_data_with_authors.authors.length - 2"
            >
              &
            </template>
          </template>
        </p>
        <p v-else>By {{ module.data.author }}</p>

        <p>Edited by SQT</p>
      </div>
    </template>
    <template #meta>
      <Puzzle.EndPanel
        :title="end_panel_title"
        :message="module.ui.won"
        :share_text
      />
      <Puzzle.Header ref="header_ref">
        <template #right>
          <template v-if="!puzzle.machine.snapshot.value.context.ended">
            <div class="contents lg:hidden">
              <MobileCluesList />
              <MobileActions
                :edition="props.edition"
                :title="module.metadata.title"
                :intro="module.data.intro"
                :author="module.data.author"
                :extra_data="module.extra_data"
              />
            </div>
            <div class="hidden lg:contents">
              <DraftModeToggle />
              <InfoAction
                :edition="props.edition"
                :title="module.metadata.title"
                :intro="module.data.intro"
                :author="module.data.author"
                :extra_data="module.extra_data"
              />
              <Reveal />
              <Check />
              <Clear />
            </div>
            <Settings :settings />
          </template>
        </template>
      </Puzzle.Header>
    </template>
    <template #content>
      <div
        class="h-full w-full relative flex flex-col lg:grid lg:grid-cols-12 lg:gap-5"
      >
        <div
          class="md:col-span-6 lg:col-span-6 xl:col-span-7 grow flex flex-col py-2 px-1 lg:p-5 overflow-hidden"
        >
          <CurrentClue />
          <svg
            ref="svg_ref"
            class="select-none mx-auto border-[0.5px] border-foreground dark:border-background max-h-full aspect-[var(--grid-width)/var(--grid-height)]"
            preserveAspectRatio="xMidYMin meet"
            :viewBox="`1 1 ${module.data.dimensions.width * CELL_SIZE} ${module.data.dimensions.height * CELL_SIZE}`"
            :style="{
              '--grid-width': `${module.data.dimensions.width}`,
              '--grid-height': `${module.data.dimensions.height}`,
            }"
            xmlns="http://www.w3.org/2000/svg"
            role="grid"
          >
            <template v-for="(row, y) in snapshot.context.cells">
              <Cell
                v-for="(cell, x) in row"
                :key="`${y}${x}`"
                :cell
                :x="{
                  display: x,
                  data: x,
                }"
                :y="{
                  display: y,
                  data: y,
                }"
              />
            </template>
          </svg>
        </div>
        <div
          class="hidden lg:col-span-6 xl:col-span-5 lg:grid lg:grid-cols-2 gap-4 pt-8"
        >
          <CluesList ref="clues_list_ref" direction="across" />
          <CluesList direction="down" />
        </div>

        <Footer />
      </div>

      <InvalidCompleteGridModal />
    </template>
  </Puzzle>
</template>
