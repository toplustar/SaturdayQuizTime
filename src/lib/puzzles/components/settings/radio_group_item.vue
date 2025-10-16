<script setup lang="ts">
import { RadioGroupIndicator, RadioGroupItem } from "radix-vue";
import { useId } from "vue";

defineProps<{
  value: string;
}>();

const id = useId();
</script>

<template>
  <div class="flex items-center gap-2">
    <RadioGroupItem
      :id
      :value
      class="size-4 shrink-0 rounded-full border border-foreground"
    >
      <RadioGroupIndicator
        class="flex items-center justify-center w-full h-full relative after:content-[''] after:block after:size-2 after:rounded-[50%] after:bg-foreground"
      />
    </RadioGroupItem>
    <label :for="id">
      <slot />
    </label>
  </div>
</template>
