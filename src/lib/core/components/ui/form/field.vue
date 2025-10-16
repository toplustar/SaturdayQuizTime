<script setup lang="ts">
import { computed, provide } from "vue";
import { form_context_key, type FormContext } from "./context";

const props = defineProps<{
  id: FormContext["id"];
  touched?: boolean;
  error?: string;
}>();

provide(form_context_key, {
  id: props.id,
  touched: computed(() => props.touched),
  error: computed(() => props.error),
});
</script>

<template>
  <div>
    <slot />
  </div>
</template>
