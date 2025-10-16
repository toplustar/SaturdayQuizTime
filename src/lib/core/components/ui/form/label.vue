<script setup lang="ts">
import { inject } from "vue";
import { form_context_key } from "./context";

const { id, touched, error } = inject(form_context_key)!;
</script>

<template>
  <div class="flex justify-between font-bold items-center">
    <label :for="id" class="block leading-normal">
      <slot />
    </label>
    <span
      v-if="touched && error"
      class="text-sm bg-theme-red text-utility-black rounded-full px-1.5 py-1"
    >
      {{ error }}
    </span>
  </div>
</template>
