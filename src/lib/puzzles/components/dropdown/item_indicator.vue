<script setup lang="ts">
import {
  DropdownMenuItemIndicator,
  Slot,
  type DropdownMenuItemIndicatorProps,
} from "radix-vue";

defineProps<DropdownMenuItemIndicatorProps>();
</script>

<template>
  <DropdownMenuItemIndicator class="inline-flex items-center justify-center">
    <Slot class="w-4">
      <slot />
    </Slot>
  </DropdownMenuItemIndicator>
</template>
