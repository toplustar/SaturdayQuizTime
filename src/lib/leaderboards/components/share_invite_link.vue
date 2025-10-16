<script setup lang="ts">
import { use_share_copy } from "~/lib/core/composables/use_share";

const props = defineProps<{
  url: string;
  compact?: boolean;
}>();

const { copied, share, copy } = use_share_copy(props.url);
</script>

<template>
  <div
    class="flex justify-between gap-2"
    :class="compact ? 'text-sm' : 'text-lg'"
  >
    <button class="button button-primary w-full" @click="share">
      Share invite
    </button>
    <button
      :disabled="copied"
      class="button button-primary-outline w-full"
      @click="copy"
    >
      {{ copied ? "Copied!" : "Copy link" }}
    </button>
  </div>
</template>
