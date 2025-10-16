<script setup lang="ts">
import { inject, ref, watch } from "vue";
import { Modal } from "~/lib/puzzles/components/modal";
import CloseIcon from "~icons/sqt/close";
import { crossword_context_key } from "../../context";

const { snapshot } = inject(crossword_context_key)!;

const open = ref(false);

watch(
  () => snapshot.value.context.grid_completed,
  (completed) => {
    if (completed) {
      open.value = true;
    }
  }
);
</script>

<template>
  <Modal v-model:open="open">
    <Modal.Content>
      <div class="flex justify-end mb-4">
        <Modal.Close
          class="button button-icon button-primary-inverted min-touch-target w-10 h-10"
        >
          <CloseIcon class="w-5 h-5" />
          <span class="sr-only">Close</span>
        </Modal.Close>
      </div>
      <Modal.Title class="font-heading text-center text-4xl font-medium mb-6">
        Close, but no cigar
      </Modal.Title>
      <Modal.Description
        class="font-subheading font-body mt-5 space-y-2 text-center"
      >
        Something's amiss. You've got incorrect letters!
      </Modal.Description>
      <Modal.Close as-child>
        <button type="button" class="mt-8 button button-primary w-full">
          Keep trying
        </button>
      </Modal.Close>
    </Modal.Content>
  </Modal>
</template>
