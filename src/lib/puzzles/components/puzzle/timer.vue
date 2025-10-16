<script setup lang="ts">
import { inject } from "vue";
import PauseIcon from "~icons/sqt/pause";
import { puzzle_context_key } from "./context";

const {
  time,
  machine: { snapshot, send },
} = inject(puzzle_context_key)!;
</script>

<template>
  <div class="justify-center items-center gap-1">
    <div class="tabular-nums font-subheading text-sm leading-none">
      {{ time }}
    </div>
    <button
      :disabled="!snapshot.can({ type: 'pause' })"
      :aria-disabled="!snapshot.can({ type: 'pause' })"
      class="rounded-full w-5 h-5 flex items-center justify-center hover:opacity-75 transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
      @click="send({ type: 'pause' })"
    >
      <PauseIcon />
    </button>
  </div>
</template>
