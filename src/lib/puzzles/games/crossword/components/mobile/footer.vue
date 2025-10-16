<script setup lang="ts">
import { inject } from "vue";
import ArrowLeftIcon from "~icons/sqt/arrow_left";
import ArrowRightIcon from "~icons/sqt/arrow_right";
import { use_current_clue } from "../../composables/use_current_clue";
import { crossword_context_key } from "../../context";
import CurrentClueReadout from "../current_clue_readout.vue";
import Keyboard from "./keyboard.vue";

const { snapshot, send } = inject(crossword_context_key)!;
const current_clue = use_current_clue();
</script>

<template>
  <div class="lg:hidden">
    <div
      class="sm-mb:hidden mx-auto h-8 max-h-[3vh] w-fit bg-background-alt text-foreground rounded-t-lg px-2"
    >
      <CurrentClueReadout />
    </div>
    <div
      class="h-[4.25rem] px-2 pb-3 bg-theme-yellow text-accent-contrast rounded-t-xl -mb-3 flex items-center gap-3"
    >
      <button
        class="shrink-0 button button-accent-contrast button-icon p-1 sm:p-1.5 min-touch-target"
        @click="
          () => {
            if (
              snapshot.context.settings.get().mobile_keyboard_arrows ===
              'next_clue'
            ) {
              send({
                type: 'select_word',
                kind: 'prev',
              });
            } else {
              send({
                type: 'move_selected_cell',
                direction: snapshot.context.axis === 'x' ? 'left' : 'up',
              });
            }
          }
        "
      >
        <ArrowLeftIcon class="size-4" />
        <span class="sr-only">
          {{
            snapshot.context.settings.get().mobile_keyboard_arrows ===
            "next_clue"
              ? "Previous word"
              : "Previous cell"
          }}
        </span>
      </button>
      <div class="relative flex-1 flex items-center justify-start h-full">
        <button
          :class="[
            'w-full h-full text-left',
            current_clue.text.length > 50
              ? 'text-base sm-mb:text-sm'
              : 'text-lg sm-mb:text-base',
          ]"
          aria-label="Switch direction"
          @click="
            send({
              type: 'select_cell',
              cell: snapshot.context.selected_cell,
            })
          "
          v-html="current_clue.text"
        />
      </div>
      <button
        class="shrink-0 button button-accent-contrast button-icon p-1 sm:p-1.5 min-touch-target"
        @click="
          () => {
            if (
              snapshot.context.settings.get().mobile_keyboard_arrows ===
              'next_clue'
            ) {
              send({
                type: 'select_word',
                kind: 'next',
              });
            } else {
              send({
                type: 'move_selected_cell',
                direction: snapshot.context.axis === 'x' ? 'right' : 'down',
              });
            }
          }
        "
      >
        <ArrowRightIcon class="size-4" />
        <span class="sr-only">
          {{
            snapshot.context.settings.get().mobile_keyboard_arrows ===
            "next_clue"
              ? "Next word"
              : "Next cell"
          }}
        </span>
      </button>
    </div>
    <Keyboard />
  </div>
</template>
