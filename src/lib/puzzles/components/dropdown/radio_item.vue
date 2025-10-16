<script setup lang="ts">
import {
  DropdownMenuRadioItem,
  useForwardPropsEmits,
  type DropdownMenuRadioItemEmits,
  type DropdownMenuRadioItemProps,
} from "radix-vue";
import { item_class } from "./styles";

const props = defineProps<DropdownMenuRadioItemProps>();
const emits = defineEmits<DropdownMenuRadioItemEmits>();

const forwarded = useForwardPropsEmits(props, emits);
</script>

<template>
  <DropdownMenuRadioItem :class="item_class" v-bind="forwarded">
    <slot />
  </DropdownMenuRadioItem>
</template>
