<script lang="ts" setup>
import { link } from "astro-typed-links/link";
import CheckIcon from "~icons/sqt/check";

const { is_completed, id, slug } = defineProps<{
  is_completed: boolean;
  id: string;
  slug: string;
}>();

const href: string = link("/editions/[id]/[...slug]/", {
  params: { id, slug },
  searchParams: new URLSearchParams({
    back_url: link("/puzzles/"),
  }),
});
</script>

<template>
  <li class="relative leading-none">
    <div
      v-if="is_completed"
      class="pointer-events-none absolute -right-1 -top-1 rounded-full bg-background p-1 text-foreground sm:right-0 sm:top-0"
    >
      <CheckIcon class="h-4 w-4" />
    </div>

    <a
      :href
      class="circle-with-text flex aspect-square h-full w-full items-center justify-center rounded-full border-[3px] border-black bg-black font-heading text-xl text-white"
    >
      <span :class="{ 'is-completed': is_completed }">
        {{ id }}
      </span>
    </a>
  </li>
</template>

<style>
.is-completed {
  @apply opacity-40 hover:opacity-100;
}
</style>
