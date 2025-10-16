<script setup lang="ts">
import { inject } from "vue";
import { puzzle_context_key } from "~/lib/puzzles/components/puzzle/context";
import { fire_confetti } from "~/lib/puzzles/confetti";
import { crossword_context_key } from "../../context";
import KeyboardKey from "./keyboard_key.vue";

defineProps<{
  letter: string;
}>();

const { snapshot, send } = inject(crossword_context_key)!;
const { machine } = inject(puzzle_context_key)!;
</script>

<template>
  <KeyboardKey
    :disabled="
      !snapshot.can({
        type: 'set_cell_value',
        value: letter,
      })
    "
    @click="
      () =>
        send({
          type: 'set_cell_value',
          value: letter,
          notify_end: () => {
            machine.send({ type: 'end' });
            fire_confetti();
          },
        })
    "
  >
    {{ letter.toUpperCase() }}
  </KeyboardKey>
</template>
