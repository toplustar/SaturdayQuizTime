<script setup lang="ts">
import { DropdownMenuLabel } from "radix-vue";
</script>

<template>
  <DropdownMenuLabel
    class="text-sm leading-normal font-bold col-start-2 pl-1 pr-2"
  >
    <slot />
  </DropdownMenuLabel>
</template>
