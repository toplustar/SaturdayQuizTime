<script setup lang="ts">
import { useActor } from "@xstate/vue";
import { computed, onMounted, ref } from "vue";
import {
  Puzzle,
  type PuzzleProps,
  type PuzzlePropsModule,
} from "~/lib/puzzles/components/puzzle";
import Settings from "~/lib/puzzles/components/settings/settings.vue";
import { format_share_text } from "~/lib/puzzles/utils/format_share_text";
import CollapseIcon from "~icons/sqt/collapse";
import ShuffleIcon from "~icons/sqt/shuffle";
import { compose_animations } from "../../../animations";
import { use_aspect_ratio_fit } from "../../../composables/use_aspect_ratio_fit";
import { use_puzzle } from "../../../composables/use_puzzle";
import { fire_confetti } from "../../../confetti";
import { use_settings } from "../composables/use_settings";
import { wordoku_machine } from "../machine";
import { wordoku_client_module } from "../modules/client";
import CornerCard from "./corner_card.vue";
import RackCard from "./rack_card.vue";
import RackDrop from "./rack_drop.vue";
import Row from "./row.vue";

const props = defineProps<
  PuzzleProps & {
    module: PuzzlePropsModule<typeof wordoku_client_module>;
  }
>();

const settings = use_settings();

const puzzle = use_puzzle({
  module: wordoku_client_module,
  props,
  pausable: true,
  create_game_machine: ({ persist_game_state }) => {
    const machine = useActor(wordoku_machine, {
      inspect: persist_game_state(),
      input: {
        solution: props.module.data.solution,
        settings,
      },
    });

    return {
      machine,
      get_end_game_props: ({ seconds }) => ({
        edition: props.edition,
        moves: machine.snapshot.value.context.moves,
        seconds,
        hints_used: machine.snapshot.value.context.hints_used,
      }),
    };
  },
});

const { snapshot, send } = puzzle.game_machine;

const notify_end = () => {
  puzzle.machine.send({ type: "end" });
  fire_confetti();
};

const show_deck_droppable = ref(false);

const get_row_props = (row: "top" | "left" | "right" | "bottom") => {
  const word_index = {
    top: 0,
    right: 1,
    bottom: 2,
    left: 3,
  }[row];

  return {
    word_index,
    pieces: snapshot.value.context.pieces.filter(
      (piece) => piece.word_index === word_index && piece.is_in_deck === false
    ),
    send,
    notify_end,
    ended: snapshot.value.context.ended,
    on_show: () => {
      show_deck_droppable.value = true;
    },
    on_hide: () => {
      show_deck_droppable.value = false;
    },
  };
};

const completion_title = computed(() => {
  return props.module.data.solution
    .map(
      (word: string) =>
        word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
    )
    .join(" ");
});

const container_ref = ref<HTMLDivElement | null>(null);
const { style } = use_aspect_ratio_fit(container_ref);

const settings_ref = ref();
const open_settings = () => {
  settings_ref.value?.open();
};

const hide_notification = ref(false);

const hide_mode_notification = () => {
  hide_notification.value = true;
  localStorage.setItem("wordoku-hide-mode-notification", "true");
};

onMounted(() => {
  const is_hidden = localStorage.getItem("wordoku-hide-mode-notification");
  if (is_hidden === "true") {
    hide_notification.value = true;
  }
});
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
        :title="completion_title"
        :message="module.ui.title"
        :share_text="
          format_share_text(
            {
              edition,
              metadata: module.metadata,
              hints: snapshot.context.hints_used > 0,
            },
            ['⏱️', puzzle.time.value],
            ['🕹️', snapshot.context.moves, 'moves']
          )
        "
        :stats="[
          { label: 'Time', value: puzzle.time.value },
          { label: 'Hints', value: snapshot.context.hints_used.toString() },
        ]"
      >
      </Puzzle.EndPanel>

      <Puzzle.Header>
        <template #right>
          <Settings ref="settings_ref" :settings />
        </template>
      </Puzzle.Header>
    </template>

    <template #content>
      <div class="flex flex-col w-full h-full">
        <div
          ref="container_ref"
          class="flex-1 py-4 px-2 flex flex-col max-w-full sm:max-w-md w-full mx-auto items-center"
        >
          <div
            class="gap-1 grid grid-cols-5 grid-rows-5 bg-utility-black dark:bg-background-alt p-1 rounded-md aspect-square"
            :style
          >
            <CornerCard :value="snapshot.context.corner_pieces[0]" />
            <CornerCard
              :value="snapshot.context.corner_pieces[1]"
              class="col-start-5"
            />
            <CornerCard
              :value="snapshot.context.corner_pieces[2]"
              class="row-start-5"
            />
            <CornerCard
              :value="snapshot.context.corner_pieces[3]"
              class="col-start-5 row-start-5"
            />
            <Row
              v-bind="get_row_props('top')"
              class="row-start-1 col-start-2 col-span-3"
            />
            <Row
              v-bind="get_row_props('left')"
              class="row-start-2 row-span-3 col-start-1 col-end-1"
            />
            <Row
              v-bind="get_row_props('right')"
              class="row-start-2 row-span-3 col-start-5 col-end-5"
            />
            <Row
              v-bind="get_row_props('bottom')"
              class="row-start-5 col-start-2 col-span-3"
            />
          </div>
        </div>

        <div
          v-if="
            settings.get().mode === 'reveal_as_you_go' && !hide_notification
          "
          class="sm-mb:text-xs text-sm text-center px-4 max-w-md text-balance w-full mx-auto pb-4"
        >
          Correct words will reveal as you go. To only reveal when the entire
          puzzle is solved, change to
          <button
            class="text-primary hover:text-primary-600 underline focus:outline-none focus:ring-2 focus:ring-primary-500 rounded"
            @click="open_settings()"
          >
            expert mode in settings.</button
          ><br />
          <button
            class="mt-1 text-primary hover:text-primary-600 underline focus:outline-none focus:ring-2 focus:ring-primary-500 rounded ml-1"
            @click="hide_mode_notification()"
          >
            Don't show me this again.
          </button>
        </div>
      </div>
    </template>

    <template #footer>
      <div
        class="sticky bottom-0 shrink-0 top-auto bg-utility-black/95 dark:bg-background-alt pt-5 pb-safe-offset-4 px-4 rounded-t-[1.5rem] w-full mx-auto grid grid-cols-1 gap-3 sm:max-w-xs"
      >
        <div class="relative">
          <div
            class="[direction:rtl] flex flex-wrap-reverse items-baseline justify-center w-full gap-1 min-h-[6rem]"
          >
            <RackCard
              v-for="(piece, index) in snapshot.context.pieces.filter(
                (piece) => piece.is_in_deck
              )"
              :key="piece.id"
              :piece
              :index
              :disabled="show_deck_droppable || snapshot.context.ended"
              style="--columns: 6; --gap: 0.25rem"
              :send
              :notify_end
            />
          </div>
          <Transition v-bind="compose_animations(['base', 'fade'])">
            <RackDrop
              v-if="show_deck_droppable"
              :send
              @hide="() => (show_deck_droppable = false)"
            />
          </Transition>
        </div>
        <div class="grid grid-cols-3 gap-3 mt-2">
          <button
            :disabled="!snapshot.can({ type: 'collapse' })"
            :aria-disabled="!snapshot.can({ type: 'collapse' })"
            class="button button-primary-outline border-utility-white text-utility-white flex items-center justify-center gap-1 text-sm"
            @click="send({ type: 'collapse' })"
          >
            <span><CollapseIcon /></span>
            <span>Collapse</span>
          </button>
          <button
            :disabled="!snapshot.can({ type: 'randomizeDeck' })"
            :aria-disabled="!snapshot.can({ type: 'randomizeDeck' })"
            class="button button-primary-outline border-utility-white text-utility-white flex items-center justify-center gap-1 text-sm"
            @click="send({ type: 'randomizeDeck' })"
          >
            <span><ShuffleIcon /></span>
            <span>Shuffle</span>
          </button>
          <button
            :disabled="!snapshot.can({ type: 'check' })"
            :aria-disabled="!snapshot.can({ type: 'check' })"
            class="button button-primary-outline border-utility-white text-utility-white text-sm"
            @click="send({ type: 'check' })"
          >
            Check
          </button>
        </div>
      </div>
    </template>
  </Puzzle>
</template>
