<script setup lang="ts">
import { useTimeout } from "@vueuse/core";
import { watch } from "vue";
import { compose_animations } from "~/lib/puzzles/animations";

const FOUR_SECONDS_IN_MS = 4000;

const props = defineProps<{ show: boolean }>();

const { ready, start, stop } = useTimeout(FOUR_SECONDS_IN_MS, {
  controls: true,
  immediate: false,
});

watch(
  () => props.show,
  (show) => {
    if (show) {
      start();
    } else {
      stop();
    }
  }
);
</script>

<template>
  <Teleport to="body">
    <Transition
      v-bind="
        compose_animations(['base', 'fade', 'delayed'], {
          enter: 'duration-150',
        })
      "
    >
      <div
        v-if="!ready"
        class="fixed inset-0 z-[100] pointer-events-none flex items-center justify-center"
      >
        <div
          class="bg-accent-contrast/90 border border-transparent dark:border-background-alt text-accent-contrast-overlay max-w-xl rounded-2xl p-4 text-lg"
        >
          <slot />
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
