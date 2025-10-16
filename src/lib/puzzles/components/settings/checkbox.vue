<script setup lang="ts">
import { Checkbox } from "radix-vue/namespaced";
import CheckIcon from "~icons/sqt/check";

defineProps<{
  title: string;
}>();

const checked = defineModel<boolean>({ required: true });
</script>

<template>
  <label class="flex items-start gap-2">
    <Checkbox.Root
      v-model:checked="checked"
      class="size-4 shrink-0 rounded-sm border border-foreground data-[state=checked]:bg-foreground data-[state=checked]:text-background"
    >
      <Checkbox.Indicator
        class="flex h-full w-full items-center justify-center text-current"
      >
        <CheckIcon class="size-4" />
      </Checkbox.Indicator>
    </Checkbox.Root>
    <span class="block">{{ title }}</span>
  </label>
</template>
