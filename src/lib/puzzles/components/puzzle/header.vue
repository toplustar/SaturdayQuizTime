<script setup lang="ts">
import { inject } from "vue";
import BackArrowIcon from "~icons/sqt/back_arrow";
import { compose_animations } from "../../animations";
import { puzzle_context_key } from "./context";
import HelpButton from "./help_button.vue";
import Timer from "./timer.vue";

defineProps<{
  floating?: boolean;
}>();

const {
  back_link,
  pausable,
  machine: { snapshot, send },
} = inject(puzzle_context_key)!;
</script>

<template>
  <Transition
    v-bind="compose_animations(['base', 'delayed', 'fade', 'slideDown'])"
  >
    <div
      v-if="snapshot.value !== 'waiting'"
      class="top-0 rounded-b-[1.5rem] flex items-center justify-center h-10 z-10 shrink-0"
      :class="[
        floating ? 'fixed w-full bg-background' : 'sticky bg-background-alt',
      ]"
    >
      <div class="flex items-center gap-4 absolute left-4">
        <a class="button button-icon min-touch-target" :href="back_link">
          <BackArrowIcon />
          <span class="sr-only">Back to edition</span>
        </a>
        <slot name="left" />
        <Timer v-if="pausable" class="flex md:hidden" />
      </div>

      <Timer v-if="pausable" class="hidden md:flex" />

      <div class="flex items-center gap-1.5 absolute right-4">
        <slot name="right"></slot>
        <button
          v-if="snapshot.context.ended"
          class="button button-primary py-1 px-2 leading-none text-sm"
          @click="send({ type: 'end' })"
        >
          Summary
        </button>
        <HelpButton v-else />
      </div>
    </div>
  </Transition>
</template>
