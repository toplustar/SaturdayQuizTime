<script setup lang="ts">
import { DropdownMenuTrigger, type DropdownMenuTriggerProps } from "radix-vue";
import Trigger from "../trigger.vue";

defineProps<DropdownMenuTriggerProps & { label: string }>();
</script>

<template>
  <DropdownMenuTrigger as-child>
    <Trigger :label chevron><slot /></Trigger>
  </DropdownMenuTrigger>
</template>
