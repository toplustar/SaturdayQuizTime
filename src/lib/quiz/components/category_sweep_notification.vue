<script setup lang="ts">
import { useTimeout } from "@vueuse/core";
import confetti from "canvas-confetti";
import { ref, watch } from "vue";

const THREE_SECONDS_IN_MS = 3000;

const props = defineProps<{ show: boolean }>();

const messages = [
  "Never in doubt!",
  "Nerd alert!",
  "Impressive!",
  "Amazing scenes!",
  "Smashed it!",
  "Perfection!",
  "Total domination!",
  "Unstoppable!",
  "A clean sweep!",
  "Outstanding!",
  "Nailed it!",
  "It's all happening!",
];

// Generate a random message
const random_message = () =>
  messages[Math.floor(Math.random() * messages.length)];

// Store the current message
const message = ref(random_message());

const { ready, start, stop } = useTimeout(THREE_SECONDS_IN_MS, {
  controls: true,
  immediate: false,
});

// Watch for the `show` prop and handle timing and random message updates
watch(
  () => props.show,
  (show) => {
    if (show) {
      // Generate a new random message
      message.value = random_message();
      start();
      //set timeout for conefetti
      setTimeout(() => {
        confetti({
          origin: { x: 0.5, y: 0.95 },
          particleCount: 100,
          spread: 200,
          ticks: 80,
        });
      }, 100);
    } else {
      stop();
    }
  }
);
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transform transition-transform duration-300 ease-out"
      leave-active-class="transform transition-transform duration-300 ease-in"
      enter-from-class="translate-y-full"
      enter-to-class="translate-y-0"
      leave-from-class="translate-y-0"
      leave-to-class="translate-y-full"
    >
      <div
        v-if="!ready"
        class="fixed inset-x-0 bottom-0 z-[100] pointer-events-none flex items-center justify-center p-4"
      >
        <div
          class="inline-block bg-foreground text-background dark:border-background-alt max-w-xl rounded-full p-2 px-4 text-lg font-heading text-center"
        >
          5/5! {{ message }}
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
