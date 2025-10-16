<script setup lang="ts">
import { inject } from "vue";
import QuestionMarkIcon from "~icons/sqt/question_mark";
import { puzzle_context_key } from "./context";

const {
  machine: { send },
} = inject(puzzle_context_key)!;
</script>

<template>
  <button
    class="button button-icon min-touch-target"
    @click="send({ type: 'showHelp' })"
  >
    <QuestionMarkIcon class="w-5 h-5" />
    <span class="sr-only">Show puzzle help</span>
  </button>
</template>
