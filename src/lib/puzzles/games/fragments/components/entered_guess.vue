<script setup lang="ts">
import { ref, watch } from "vue";

const props = defineProps<{
  entered_guess: {
    value: string;
    correct: boolean;
  };
}>();

const emit = defineEmits<{
  clear: [];
}>();

const visible_entry = ref("");
const animating = ref(false);
const fading = ref(false);

watch(
  () => props.entered_guess,
  (new_guess) => {
    if (new_guess.correct) {
      animating.value = true;
      visible_entry.value = new_guess.value;

      setTimeout(() => {
        animating.value = false;
        fading.value = true;
        setTimeout(() => {
          fading.value = false;
          emit("clear");
        }, 200);
      }, 1500);
    } else {
      visible_entry.value = new_guess.value;
    }
  },
  { immediate: true }
);
</script>

<template>
  <div
    class="h-10 flex items-center justify-center font-subheading uppercase text-xl relative md-mb-dn:h-6 md-mb-dn:text-base md-mb-dn:pb-2"
  >
    <span
      :class="[
        'transition-opacity duration-300 ease-in-out',
        animating && 'gradient-animation',
        fading ? 'opacity-0' : 'opacity-100',
      ]"
    >
      {{ visible_entry }}
    </span>
  </div>
</template>

<style scoped>
.gradient-animation {
  background: linear-gradient(
    to right,
    rgb(var(--foreground) / 1) 45%,
    rgb(var(--color-theme-gold) / 1) 45%,
    rgb(var(--color-theme-gold) / 1) 55%,
    rgb(var(--foreground) / 1) 55%
  );
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  animation: beam_animation 1.5s ease-in-out infinite;
  background-size: 400% 100%;
}

@keyframes beam_animation {
  0% {
    background-position: 100% 0;
  }

  100% {
    background-position: 0 0;
  }
}
</style>
