<script setup lang="ts">
import { computed, inject } from "vue";
import { use_current_clue } from "../composables/use_current_clue";
import { crossword_context_key } from "../context";
import { traverse } from "../utils/traverse";

const context = inject(crossword_context_key)!;
const { snapshot } = context;
const current_clue = use_current_clue();

const should_show_dividers = computed(() => {
  const settings = snapshot.value.context.settings.get();

  // Always show dividers for cryptic crosswords, conditionally for regular crosswords
  return (
    context.module_name === "crypticcrossword" ||
    settings.show_multi_word_dividers
  );
});

const current_word = computed(() => {
  const { cells, selected_cell, axis } = snapshot.value.context;

  const word_as_string: Array<string> = [];
  traverse(cells, ({ cell }) => {
    if (!cell.playable) {
      return;
    }

    if (cell.words[axis] !== selected_cell.words[axis]) {
      return;
    }

    word_as_string.push(!cell.filled ? "_" : cell.value);
  });

  return word_as_string;
});

const readout_items = computed(() => {
  const word = current_word.value;
  const { enumeration, enumeration_separators } = current_clue.value;

  if (
    enumeration !== null &&
    Array.isArray(enumeration) &&
    enumeration.length > 1
  ) {
    const items: Array<string> = [];
    let cursor = 0;
    enumeration.forEach((len, index) => {
      items.push(...word.slice(cursor, cursor + len));
      cursor += len;
      if (index < enumeration.length - 1) {
        // Use the separator type to determine spacing
        const separator = enumeration_separators?.[index] || "space";
        const separator_char = separator === "hyphen" ? "-" : " ";
        // Only add space separators if dividers should be shown
        if (separator_char !== " " || should_show_dividers.value) {
          items.push(separator_char);
        }
      }
    });
    return items;
  }

  return word;
});

const STRETCH_SCALER = 0.6;
</script>

<template>
  <svg
    class="w-full h-full font-puzzle-mono"
    :viewBox="`0 0 ${readout_items.length * STRETCH_SCALER + 0.25} 1`"
  >
    <g
      v-for="(letter, index) in readout_items"
      :key="index"
      :transform="`translate(${index * STRETCH_SCALER}, 0)`"
    >
      <text
        v-if="letter !== ' ' && letter !== '-'"
        font-size=".04em"
        x="0.45"
        y="0.75"
        text-anchor="middle"
        class="fill-foreground"
      >
        {{ letter.toUpperCase() }}
      </text>
      <text
        v-else-if="letter === '-'"
        font-size=".04em"
        x="0.45"
        y="0.75"
        text-anchor="middle"
        class="fill-foreground font-bold"
      >
        {{ letter }}
      </text>
    </g>
  </svg>
</template>
