<script setup lang="ts">
import BackspaceIcon from "~icons/sqt/backspace";
import ResetIcon from "~icons/sqt/reset";
import KeyboardKey from "./keyboard_key.vue";
import KeyboardLetter from "./keyboard_letter.vue";

defineEmits<{
  letter_click: [letter: string];
  backspace: [];
  reset: [];
}>();

defineProps<{
  can_reset: boolean;
}>();
</script>

<template>
  <div
    class="grid gap-1 px-2 pb-2 bg-foreground rounded-t-xl select-none dark:bg-background dark:text-foreground"
    :style="{
      gridTemplateColumns: 'repeat(20, minmax(0, 1fr))',
    }"
  >
    <!-- First row -->
    <KeyboardLetter letter="q" @click="$emit('letter_click', $event)" />
    <KeyboardLetter letter="w" @click="$emit('letter_click', $event)" />
    <KeyboardLetter letter="e" @click="$emit('letter_click', $event)" />
    <KeyboardLetter letter="r" @click="$emit('letter_click', $event)" />
    <KeyboardLetter letter="t" @click="$emit('letter_click', $event)" />
    <KeyboardLetter letter="y" @click="$emit('letter_click', $event)" />
    <KeyboardLetter letter="u" @click="$emit('letter_click', $event)" />
    <KeyboardLetter letter="i" @click="$emit('letter_click', $event)" />
    <KeyboardLetter letter="o" @click="$emit('letter_click', $event)" />
    <KeyboardLetter letter="p" @click="$emit('letter_click', $event)" />
    <!-- Second row -->
    <KeyboardLetter
      letter="a"
      class="col-start-2"
      @click="$emit('letter_click', $event)"
    />
    <KeyboardLetter letter="s" @click="$emit('letter_click', $event)" />
    <KeyboardLetter letter="d" @click="$emit('letter_click', $event)" />
    <KeyboardLetter letter="f" @click="$emit('letter_click', $event)" />
    <KeyboardLetter letter="g" @click="$emit('letter_click', $event)" />
    <KeyboardLetter letter="h" @click="$emit('letter_click', $event)" />
    <KeyboardLetter letter="j" @click="$emit('letter_click', $event)" />
    <KeyboardLetter letter="k" @click="$emit('letter_click', $event)" />
    <KeyboardLetter letter="l" @click="$emit('letter_click', $event)" />
    <!-- Third row -->
    <KeyboardKey
      large
      class="text-sm"
      :disabled="!can_reset"
      :aria-disabled="!can_reset"
      @click="$emit('reset')"
    >
      <ResetIcon class="size-6" />
      <span class="sr-only">Clear</span>
    </KeyboardKey>
    <KeyboardLetter letter="z" @click="$emit('letter_click', $event)" />
    <KeyboardLetter letter="x" @click="$emit('letter_click', $event)" />
    <KeyboardLetter letter="c" @click="$emit('letter_click', $event)" />
    <KeyboardLetter letter="v" @click="$emit('letter_click', $event)" />
    <KeyboardLetter letter="b" @click="$emit('letter_click', $event)" />
    <KeyboardLetter letter="n" @click="$emit('letter_click', $event)" />
    <KeyboardLetter letter="m" @click="$emit('letter_click', $event)" />
    <KeyboardKey
      large
      @click="
        () => {
          $emit('backspace');
        }
      "
    >
      <BackspaceIcon class="size-6" />
      <span class="sr-only">Remove letter</span>
    </KeyboardKey>
  </div>
</template>
