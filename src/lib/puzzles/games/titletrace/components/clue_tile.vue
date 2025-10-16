<script setup lang="ts">
import { onMounted, ref, watch } from "vue";

interface Clue {
  text: string;
  revealed: boolean;
}

interface Props {
  clue: Clue;
  index: number;
}

const props = defineProps<Props>();

const is_flipped = ref(false);

// On mount, delay flip if clue is revealed
onMounted(() => {
  if (props.clue.revealed) {
    setTimeout(() => {
      is_flipped.value = true;
    }, 500);
  } else {
    is_flipped.value = false;
  }
});

watch(
  () => props.clue.revealed,
  (revealed, _old) => {
    if (revealed) {
      is_flipped.value = true;
    } else {
      is_flipped.value = false;
    }
  }
);
</script>

<template>
  <li
    :class="[
      'flippable transition-transform duration-500 h-10 md-mb:h-8',
      is_flipped && '[transform:rotateX(180deg)]',
    ]"
  >
    <!-- Front face (hidden) -->
    <div
      class="flippable__face bg-background-alt font-subheading uppercase flex items-center justify-center rounded-md"
    >
      Clue {{ index + 1 }}
    </div>

    <!-- Back face (revealed) -->
    <div
      class="flippable__face bg-foreground text-background [transform:rotateX(180deg)] inset-0 font-subheading uppercase flex items-center justify-center rounded-md"
    >
      {{ clue.text }}
    </div>
  </li>
</template>

<style>
.flippable {
  transform-style: preserve-3d;
}
.flippable__face {
  backface-visibility: hidden;
  position: absolute;
  width: 100%;
  height: 100%;
}
</style>
