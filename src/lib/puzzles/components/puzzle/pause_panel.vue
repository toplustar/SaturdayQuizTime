<script setup lang="ts">
import { inject } from "vue";
import { Modal } from "~/lib/puzzles/components/modal";
import { puzzle_context_key } from "./context";

const {
  machine: { snapshot, send },
} = inject(puzzle_context_key)!;
</script>

<template>
  <Modal :open="snapshot.matches({ running: { paused: 'showingPause' } })">
    <Modal.Content :dismissable="false" :z_index="99">
      <Modal.Title class="font-heading text-2xl font-medium text-center">
        Game Paused
      </Modal.Title>
      <Modal.Description
        class="font-subheading font-body mt-5 space-y-2 text-center"
      >
        Ready again? Let's go!
      </Modal.Description>
      <Modal.Footer class="justify-center">
        <button class="button button-primary" @click="send({ type: 'resume' })">
          Resume
        </button>
      </Modal.Footer>
    </Modal.Content>
  </Modal>
</template>
