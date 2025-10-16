<script setup lang="ts">
import type { CollectionEntry } from "astro:content";
import { Modal } from "~/lib/puzzles/components/modal";
import CloseIcon from "~icons/sqt/close";
import InfoIcon from "~icons/sqt/info";
import Trigger from "../../../../components/trigger.vue";

const { edition, title } = defineProps<{
  title: string;
  edition: string;
  intro?: string;
  author?: string | Array<string>;
  extra_data?: {
    authors?: Array<CollectionEntry<"authors">>;
  };
}>();

const model = defineModel<boolean>("open");

// TODO: Replace BIO label with icon
</script>

<template>
  <Modal v-model:open="model">
    <Modal.Trigger as-child>
      <Trigger label="Info">
        <InfoIcon class="size-6" />
        <span class="sr-only">Show puzzle help</span>
      </Trigger>
    </Modal.Trigger>
    <Modal.Content>
      <div class="flex items-center justify-between mb-4 gap-5">
        <Modal.Title class="font-heading text-2xl font-medium max-w-3/4">
          {{ title }}
        </Modal.Title>
        <Modal.Close
          class="button button-icon min-touch-target button-accent-contrast w-10 h-10 shrink-0"
        >
          <CloseIcon class="w-5 h-5" />
          <span class="sr-only">Close</span>
        </Modal.Close>
      </div>
      <p v-if="intro" class="mt-5 font-subheading">
        {{ intro }}
      </p>
      <div class="mt-5 font-body text-sm space-y-1">
        <p class="font-subheading">Edition #{{ edition }}</p>
        <p v-if="extra_data?.authors">
          By
          <template
            v-for="(authorEntry, index) in extra_data.authors"
            :key="authorEntry.id"
          >
            <a
              :href="`/authors/${authorEntry.id}`"
              class="underline hover:no-underline"
              >{{ authorEntry.data.name }}</a
            ><template v-if="index < extra_data.authors.length - 2">, </template
            ><template v-else-if="index === extra_data.authors.length - 2">
              &
            </template>
          </template>
        </p>
        <p v-else-if="author">By {{ author }}</p>

        <p>Edited by SQT</p>
      </div>
    </Modal.Content>
  </Modal>
</template>
