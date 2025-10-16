<script setup lang="ts">
import { inject } from "vue";
import PencilIcon from "~icons/sqt/pencil";
import { crossword_context_key } from "../../context";

const { snapshot, send } = inject(crossword_context_key)!;
</script>

<template>
  <button
    :class="[
      'button text-sm py-1 px-2',
      snapshot.context.draft
        ? 'button-accent [--accent-color:--color-theme-yellow]'
        : 'button-primary',
    ]"
    @click="() => send({ type: 'toggle_draft_mode' })"
  >
    <PencilIcon class="size-4 -ml-1 mr-1" />
    <span>{{ snapshot.context.draft ? "Normal mode" : "Pencil mode" }}</span>
  </button>
</template>
