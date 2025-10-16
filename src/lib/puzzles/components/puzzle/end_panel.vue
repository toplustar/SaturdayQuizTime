<script setup lang="ts">
import { useTimeout } from "@vueuse/core";
import { computed, inject } from "vue";
import { user_share } from "~/lib/core/composables/use_share";
import { Modal } from "~/lib/puzzles/components/modal";
import BackArrowIcon from "~icons/sqt/back_arrow";
import CloseIcon from "~icons/sqt/close";
import ShareIcon from "~icons/sqt/share";
import { puzzle_context_key } from "./context";
import Stats from "./stats.vue";

const props = defineProps<{
  message: string;
  title: string;
  subtitle?: string;
  description?: string;
  share_text: string;
  stats?: Array<{ label: string; value: string }>;
}>();

const {
  machine: { snapshot, send },
  back_link,
} = inject(puzzle_context_key)!;

const text = computed(() => props.share_text);

const { ready, start } = useTimeout(2000, { controls: true, immediate: false });

const { share, copy } = user_share({
  text,
  on_copy() {
    start();
  },
});
</script>

<template>
  <Modal
    :open="snapshot.matches({ running: { ended: 'idle' } })"
    @update:open="
      (v) => {
        if (!v && snapshot.can({ type: 'resume' })) {
          send({ type: 'resume' });
        }
      }
    "
  >
    <Modal.Content class="!bg-accent !text-accent-contrast">
      <div class="flex justify-center mb-4 h-10 relative items-center w-full">
        <p class="font-subheading font-body">{{ message }}</p>
        <Modal.Close
          class="button button-icon min-touch-target button-accent-contrast absolute right-0 w-10 h-10"
        >
          <CloseIcon class="w-5 h-5" />
          <span class="sr-only">Close</span>
        </Modal.Close>
      </div>
      <Modal.Title
        class="font-heading text-4xl font-medium text-center text-balance"
        as-child
      >
        <h2 v-html="title"></h2>
      </Modal.Title>
      <h2
        v-if="subtitle"
        class="font-subheading uppercase text-base font-body text-center mt-2"
      >
        {{ subtitle }}
      </h2>
      <div class="mt-6 space-y-2">
        <Stats v-if="stats" :stats />
        <slot />
      </div>
      <Modal.Description
        class="font-subheading font-body mt-6 space-y-2 px-2 text-center"
      >
        {{ description }}
      </Modal.Description>
      <div class="mt-6 grid gap-2">
        <div class="grid grid-cols-2 gap-2">
          <a :href="back_link" class="button button-accent-contrast gap-2">
            <BackArrowIcon />
            <span>More puzzles</span>
          </a>
          <button
            class="button button-accent-contrast-outline gap-2"
            @click="share"
          >
            <ShareIcon />
            <span>Share result</span>
          </button>
        </div>
        <button
          class="button button-link hidden sm:block"
          :disabled="!ready"
          @click="copy"
        >
          {{ ready ? "Or copy results to clipboard" : "Copied!" }}
        </button>
      </div>
    </Modal.Content>
  </Modal>
</template>
