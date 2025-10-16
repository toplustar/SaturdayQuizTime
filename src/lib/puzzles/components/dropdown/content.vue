<script setup lang="ts">
import {
  DropdownMenuContent,
  DropdownMenuPortal,
  useForwardPropsEmits,
  type DropdownMenuContentEmits,
  type DropdownMenuContentProps,
} from "radix-vue";
import { compose_animations } from "~/lib/puzzles/animations";

const props = withDefaults(defineProps<DropdownMenuContentProps>(), {
  side: "bottom",
  align: "end",
  sideOffset: 5,
  loop: true,
});
const emits = defineEmits<DropdownMenuContentEmits>();

const forwarded = useForwardPropsEmits(props, emits);
</script>

<template>
  <DropdownMenuPortal>
    <Transition
      v-bind="
        compose_animations(['base', 'fade'], {
          enter: 'duration-150',
          leave: 'duration-150',
        })
      "
    >
      <DropdownMenuContent
        class="bg-background py-1 rounded-lg border-2 border-foreground/25 w-[--radix-select-trigger-width] min-w-32 z-50 select-none grid grid-cols-[auto_1fr]"
        v-bind="forwarded"
      >
        <slot />
      </DropdownMenuContent>
    </Transition>
  </DropdownMenuPortal>
</template>
