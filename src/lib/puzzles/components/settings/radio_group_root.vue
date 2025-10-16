<script setup lang="ts">
import {
  RadioGroupRoot,
  useForwardPropsEmits,
  type RadioGroupRootEmits,
  type RadioGroupRootProps,
} from "radix-vue";

const props = defineProps<RadioGroupRootProps & { label: string }>();
const emits = defineEmits<RadioGroupRootEmits>();

const forwarded = useForwardPropsEmits(props, emits);
</script>

<template>
  <RadioGroupRoot
    v-bind="forwarded"
    :aria-label="label"
    class="grid grid-cols-1 gap-2"
  >
    <slot />
  </RadioGroupRoot>
</template>
