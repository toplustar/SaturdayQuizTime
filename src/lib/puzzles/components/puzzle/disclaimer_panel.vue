<script setup lang="ts">
import { inject } from "vue";
import { Modal } from "~/lib/puzzles/components/modal";
import CloseIcon from "~icons/sqt/close";
import { puzzle_context_key } from "./context";

const {
  machine: { snapshot, send },
} = inject(puzzle_context_key)!;
</script>

<template>
  <Modal
    :open="snapshot.matches({ running: { paused: 'showingDisclaimer' } })"
    @update:open="
      (v) => {
        if (!v) {
          send({ type: 'resume' });
        }
      }
    "
  >
    <Modal.Content>
      <div class="flex items-center justify-between mb-4 gap-5">
        <Modal.Title class="font-heading text-2xl font-medium max-w-3/4">
          Update
        </Modal.Title>
        <Modal.Close
          class="button button-icon min-touch-target button-accent-contrast w-10 h-10"
        >
          <CloseIcon class="w-5 h-5" />
          <span class="sr-only">Close</span>
        </Modal.Close>
      </div>
      <Modal.Description class="font-body mt-5 space-y-2">
        <div class="prose dark:prose-invert">
          <slot />
        </div>
      </Modal.Description>
    </Modal.Content>
  </Modal>
</template>
