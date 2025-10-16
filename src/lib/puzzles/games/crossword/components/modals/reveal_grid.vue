<script setup lang="ts">
import { inject } from "vue";
import { Modal } from "~/lib/puzzles/components/modal";
import { puzzle_context_key } from "~/lib/puzzles/components/puzzle/context";
import CloseIcon from "~icons/sqt/close";
import { crossword_context_key } from "../../context";

const model = defineModel<boolean>("open", { required: true });

const { send } = inject(crossword_context_key)!;
const { machine } = inject(puzzle_context_key)!;
</script>

<template>
  <Modal v-model:open="model">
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
        Are you sure you want to reveal the crossword?
      </Modal.Title>
      <Modal.Description
        class="font-subheading font-body mt-5 space-y-2 text-center"
      >
        This can't be undone.
      </Modal.Description>
      <div class="grid grid-cols-2 gap-2 mt-8">
        <Modal.Close as-child>
          <button type="button" class="button button-primary-outline">
            Cancel
          </button>
        </Modal.Close>
        <Modal.Close as-child>
          <button
            type="button"
            class="button button-primary"
            @click="
              () =>
                send({
                  type: 'reveal',
                  kind: 'grid',
                  notify_end: () => machine.send({ type: 'end' }),
                })
            "
          >
            Show it!
          </button>
        </Modal.Close>
      </div>
    </Modal.Content>
  </Modal>
</template>
