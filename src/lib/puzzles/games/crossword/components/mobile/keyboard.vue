<script setup lang="ts">
import { inject } from "vue";
import BackspaceIcon from "~icons/sqt/backspace";
import PencilIcon from "~icons/sqt/pencil";
import { crossword_context_key } from "../../context";
import KeyboardKey from "./keyboard_key.vue";
import KeyboardLetter from "./keyboard_letter.vue";

const { snapshot, send } = inject(crossword_context_key)!;
</script>

<template>
  <div
    class="grid gap-1 p-2 bg-background rounded-t-xl select-none"
    :style="{
      gridTemplateColumns: 'repeat(20, minmax(0, 1fr))',
    }"
  >
    <!-- First row -->
    <KeyboardLetter letter="q" />
    <KeyboardLetter letter="w" />
    <KeyboardLetter letter="e" />
    <KeyboardLetter letter="r" />
    <KeyboardLetter letter="t" />
    <KeyboardLetter letter="y" />
    <KeyboardLetter letter="u" />
    <KeyboardLetter letter="i" />
    <KeyboardLetter letter="o" />
    <KeyboardLetter letter="p" />
    <!-- Second row -->
    <KeyboardLetter letter="a" class="col-start-2" />
    <KeyboardLetter letter="s" />
    <KeyboardLetter letter="d" />
    <KeyboardLetter letter="f" />
    <KeyboardLetter letter="g" />
    <KeyboardLetter letter="h" />
    <KeyboardLetter letter="j" />
    <KeyboardLetter letter="k" />
    <KeyboardLetter letter="l" />
    <!-- Third row -->
    <KeyboardKey
      large
      :active="snapshot.context.draft"
      class="text-sm"
      @click="() => send({ type: 'toggle_draft_mode' })"
    >
      <PencilIcon class="size-6" />
      <span class="sr-only">
        {{ snapshot.context.draft ? "Put down pencil" : "Use pencil" }}
      </span>
    </KeyboardKey>
    <KeyboardLetter letter="z" />
    <KeyboardLetter letter="x" />
    <KeyboardLetter letter="c" />
    <KeyboardLetter letter="v" />
    <KeyboardLetter letter="b" />
    <KeyboardLetter letter="n" />
    <KeyboardLetter letter="m" />
    <KeyboardKey
      large
      :disabled="!snapshot.can({ type: 'clear_cell', kind: 'prev' })"
      @click="send({ type: 'clear_cell', kind: 'prev' })"
    >
      <BackspaceIcon class="size-6" />
      <span class="sr-only">Remove letter</span>
    </KeyboardKey>
  </div>
</template>
