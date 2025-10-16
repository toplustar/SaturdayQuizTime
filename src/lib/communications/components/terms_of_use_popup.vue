<script setup lang="ts">
import { useBrowserLocation, useStorage } from "@vueuse/core";
import { computed } from "vue";
import { Modal } from "~/lib/puzzles/components/modal";

const tos_update = useStorage("tos-update", false, window.localStorage);
const location = useBrowserLocation();
const open = computed(
  () =>
    !location.value.pathname?.startsWith("/terms-of-use") &&
    !location.value.pathname?.startsWith("/privacy-policy") &&
    !tos_update.value
);
</script>

<template>
  <Modal :open @update:open="(v) => (tos_update = !v)">
    <Modal.Content :dismissable="false">
      <Modal.Title class="font-heading text-3xl text-center text-balance">
        We've Updated our Terms of Use
      </Modal.Title>
      <Modal.Description class="font-body mt-5 text-center text-balance">
        Please review our updated
        <a href="/terms-of-use" class="underline">Terms of Use</a> and
        <a href="/privacy-policy" class="underline">Privacy Policy</a>. By
        continuing, you agree to the updated Terms listed.
      </Modal.Description>
      <div class="flex justify-center mt-5">
        <Modal.Close class="button button-primary">
          Accept and continue
        </Modal.Close>
      </div>
    </Modal.Content>
  </Modal>
</template>
