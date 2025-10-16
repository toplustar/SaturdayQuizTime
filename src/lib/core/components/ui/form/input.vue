<script setup lang="ts">
import { Slot } from "radix-vue";
import { inject } from "vue";
import CheckIcon from "~icons/sqt/check";
import CloseIcon from "~icons/sqt/close";
import { form_context_key } from "./context";

defineProps<{
  prefix?: string;
}>();

const { id, touched, error } = inject(form_context_key)!;
</script>

<template>
  <div class="mt-1 flex tabular-nums font-bold text-lg relative">
    <span
      v-if="prefix"
      class="inline-flex items-center rounded-l-full border-2 border-foreground border-r-0 px-3 bg-background"
    >
      {{ prefix }}
    </span>
    <Slot
      :id
      class="block w-full min-w-0 flex-1 rounded-r-full border-0 py-2.5 text-foreground ring-foreground ring-2 ring-inset placeholder:text-foreground/60 focus:ring-[3px] focus:outline-none px-3 tracking-wide disabled:opacity-50"
      :class="[prefix ? 'rounded-none' : 'rounded-l-full']"
    >
      <slot />
    </Slot>
    <div
      v-if="touched"
      class="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2"
    >
      <div
        :class="[
          'rounded-full text-utility-black p-1.5',
          error ? 'bg-theme-red' : 'bg-theme-green',
        ]"
      >
        <CloseIcon v-if="error" class="h-4 w-4" aria-hidden="true" />
        <CheckIcon v-else class="h-4 w-4" aria-hidden="true" />
      </div>
    </div>
  </div>
</template>
