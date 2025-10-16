<script setup lang="ts">
import KeyboardKey from "./keyboard_key.vue";

defineProps<{
  letter: string;
}>();

defineEmits<{
  click: [letter: string];
}>();
</script>

<template>
  <KeyboardKey
    :disabled="false"
    @click="
      () => {
        // For titletrace, we could use this for revealing letters or other functionality
        // For now, just emit a click event that can be handled by parent
        $emit('click', letter);
      }
    "
  >
    {{ letter.toUpperCase() }}
  </KeyboardKey>
</template>
