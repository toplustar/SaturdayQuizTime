<script setup lang="ts">
import { computed } from "vue";

interface Props {
  word_index: number;
  letter_index: number;
  letter: string;
  revealed: boolean;
  input: string;
  selected_cell: {
    word_index: number;
    letter_index: number;
  };
  global_letter_index: number;
  is_solved: boolean;
  longest_word_length: number;
  number_of_words: number;
  total_letters: number;
}

const props = defineProps<Props>();

const emit =
  defineEmits<
    (e: "select_cell", word_index: number, letter_index: number) => void
  >();

const select_cell = () => {
  emit("select_cell", props.word_index, props.letter_index);
};

const max_width = computed(() => {
  if (props.number_of_words >= 3 && props.total_letters > 20) {
    return "1.5rem";
  }
  return "2.5rem";
});
</script>

<template>
  <div
    class="flippable solution-tile aspect-[3/4] flex items-center justify-center text-lg font-bold rounded-md shrink-0 transition-transform duration-500"
    :class="{
      '[transform:rotateX(180deg)]': revealed,
      'text-muted-foreground': !revealed,
      solved: is_solved,
    }"
    :style="{
      '--i': global_letter_index,
      '--maximum-width': max_width,
    }"
    @click="select_cell"
  >
    <!-- Front face (input/guess) -->
    <div
      class="flippable__face w-full h-full flex items-center justify-center border-2 border-foreground bg-background rounded-md"
      :class="{
        'bg-theme-red/40 dark:bg-theme-purple text-utility-black':
          selected_cell.word_index === word_index &&
          selected_cell.letter_index === letter_index,
      }"
    >
      <svg
        v-if="input"
        class="w-full h-full"
        viewBox="0 0 100 100"
        preserveAspectRatio="xMidYMid meet"
      >
        <text
          x="50"
          y="0"
          text-anchor="middle"
          dominant-baseline="hanging"
          class="font-puzzle-regular fill-current"
          font-size="100"
        >
          {{ input.toUpperCase() }}
        </text>
      </svg>
    </div>
    <!-- Back face (revealed/correct letter) -->
    <div
      class="flippable__face w-full h-full flex items-center justify-center [transform:rotateX(180deg)] bg-foreground text-background font-bold border-2 border-foreground rounded-md"
    >
      <svg
        v-if="letter"
        class="w-full h-full"
        viewBox="0 0 100 100"
        preserveAspectRatio="xMidYMid meet"
      >
        <text
          x="50"
          y="0"
          text-anchor="middle"
          dominant-baseline="hanging"
          class="font-puzzle-regular fill-current"
          font-size="100"
        >
          {{ letter.toUpperCase() }}
        </text>
      </svg>
    </div>
  </div>
</template>

<style scoped>
.solution-tile {
  flex-shrink: 0;
  --gap-width: 3px;
  --number-of-gaps: calc(var(--longest-word-length) - 1);
  --total-gap-width: calc(var(--number-of-gaps) * var(--gap-width));
  --gutter-width: 1rem;
  --number-of-gutters: 2;
  --total-gutter-width: calc(var(--number-of-gutters) * var(--gutter-width));
  --screen-width: 100vw;
  --total-width: calc(
    var(--screen-width) - var(--total-gutter-width) - var(--total-gap-width)
  );
  --minimum-width: calc(var(--total-width) / var(--longest-word-length));
  min-width: min(var(--minimum-width), var(--maximum-width));
  width: min(var(--minimum-width), var(--maximum-width));
  --transition-duration: 0.5s;
  --transition-stagger: 0.4s;
  --transition-interval: calc(
    var(--transition-duration) - var(--transition-stagger)
  );
  --interval-index: var(--i);
}

.solution-tile.solved {
  transition-delay: calc(var(--transition-interval) * var(--interval-index));
}
</style>
