<script setup lang="ts">
import {
  DropdownMenuCheckboxItem,
  useForwardPropsEmits,
  type DropdownMenuCheckboxItemEmits,
  type DropdownMenuCheckboxItemProps,
} from "radix-vue";
import { item_class } from "./styles";

const props = defineProps<DropdownMenuCheckboxItemProps>();
const emits = defineEmits<DropdownMenuCheckboxItemEmits>();

const forwarded = useForwardPropsEmits(props, emits);
</script>

<template>
  <DropdownMenuCheckboxItem :class="item_class" v-bind="forwarded">
    <slot />
  </DropdownMenuCheckboxItem>
</template>
