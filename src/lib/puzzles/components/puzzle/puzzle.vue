<script setup lang="ts">
import { provide } from "vue";
import { compose_animations } from "../../animations";
import type { use_puzzle } from "../../composables/use_puzzle";
import Notification from "../notification.vue";
import { puzzle_context_key } from "./context";
import DisclaimerPanel from "./disclaimer_panel.vue";
import HelpPanel from "./help_panel.vue";
import PausePanel from "./pause_panel.vue";
import StartPanel from "./start_panel.vue";

const props = defineProps<{
  puzzle: ReturnType<typeof use_puzzle>;
  content_class?: string;
}>();

provide(puzzle_context_key, props.puzzle);
</script>

<template>
  <div
    class="flex-1 flex flex-col bg-background h-full overflow-hidden max-h-full"
  >
    <Transition v-bind="compose_animations(['base', 'fade'])">
      <div
        v-if="!puzzle.machine.snapshot.value.context.loaded"
        class="fixed inset-0 z-40 flex flex-col items-center justify-center bg-background"
      >
        <span class="sr-only">Loading</span>
      </div>
    </Transition>
    <StartPanel>
      <slot name="start-panel" />
    </StartPanel>
    <HelpPanel>
      <slot name="help" />
    </HelpPanel>
    <DisclaimerPanel v-if="puzzle.metadata.disclaimer.show">
      <slot name="disclaimer" />
    </DisclaimerPanel>
    <PausePanel />
    <slot name="meta" />
    <Transition v-bind="compose_animations(['base', 'delayed', 'fade'])">
      <div
        v-if="props.puzzle.machine.snapshot.value.value !== 'waiting'"
        :class="['flex flex-1', content_class]"
      >
        <slot name="content" />
      </div>
    </Transition>
    <Transition
      v-if="$slots.footer"
      v-bind="compose_animations(['base', 'delayed', 'fade', 'slideUp'])"
    >
      <div v-if="props.puzzle.machine.snapshot.value.value !== 'waiting'">
        <slot name="footer" />
      </div>
    </Transition>
    <slot />
    <Notification :show="!!puzzle.error.value">
      {{ puzzle.error.value }}
    </Notification>
  </div>
</template>
