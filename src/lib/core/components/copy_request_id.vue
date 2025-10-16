<script setup lang="ts">
import { useClipboard, useTimeout } from "@vueuse/core";

const props = defineProps<{
  request_id: string;
}>();

const { ready, start } = useTimeout(2000, { controls: true, immediate: false });
const { copy: _copy } = useClipboard();

const copy = () => {
  _copy(props.request_id);
  start();
};
</script>

<template>
  <button
    class="button button-primary text-lg"
    :disabled="!ready"
    @click="copy"
  >
    {{ ready ? "Copy" : "Copied" }}
  </button>
</template>
