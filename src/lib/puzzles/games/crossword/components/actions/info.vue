<script setup lang="ts">
import type { CollectionEntry } from "astro:content";
import InfoIcon from "~icons/sqt/info";
import InfoModal from "../modals/info.vue";

const { edition, title, intro, author, extra_data } = defineProps<{
  edition: string;
  title: string;
  intro?: string;
  author?: string | Array<string>;
  extra_data?: {
    authors?: Array<CollectionEntry<"authors">>;
  };
}>();
</script>

<template>
  <InfoModal :edition :title :intro :author :extra_data>
    <InfoIcon />
  </InfoModal>
</template>
