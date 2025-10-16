<script setup lang="ts">
import { computed } from "vue";
import ValidIcon from "~icons/sqt/check";
import InvalidIcon from "~icons/sqt/miss";
import SkipIcon from "~icons/sqt/skip";
import type { Clue } from "../types";

const props = withDefaults(
  defineProps<{
    clues: Array<Clue>;
    end_panel?: boolean;
  }>(),
  { end_panel: false }
);

const highlight_index = computed(() =>
  props.clues.findIndex((c) => c.answer.type === "pending")
);
</script>

<template>
  <div class="flex items-center space-x-2 shrink-0 justify-center select-none">
    <div
      v-for="(clue, i) in clues"
      :key="i"
      class="h-6 w-6 p-0.5 relative rounded-full border-3 flex items-center justify-center transition-colors"
      :class="[
        end_panel ? 'text-white' : 'text-background',
        end_panel
          ? clue.answer.type === 'pending'
            ? 'bg-transparent border-accent-contrast'
            : 'border-accent-contrast bg-accent-contrast'
          : clue.answer.type === 'pending'
            ? 'border-background-alt bg-background-alt'
            : 'border-foreground bg-foreground',
        i === highlight_index && !end_panel && '!border-foreground',
      ]"
    >
      <SkipIcon v-if="clue.answer.type === 'skipped'" />
      <InvalidIcon
        v-else-if="clue.answer.type === 'answered' && !clue.answer.valid"
      />
      <ValidIcon
        v-else-if="clue.answer.type === 'answered' && clue.answer.valid"
      />
    </div>
  </div>
</template>
