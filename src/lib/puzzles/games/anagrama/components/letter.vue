<script setup lang="ts">
withDefaults(
  defineProps<{
    valid?: boolean;
    disabled?: boolean;
    as?: "button" | "div";
    class?: string;
    size?: "sm" | "md";
    letter_tile_font_size?: string;
  }>(),
  {
    as: "button",
    valid: undefined,
    disabled: (props) => props.as === "button",
    size: "md",
  }
);

defineEmits<{
  click: [payload: MouseEvent];
}>();
</script>

<template>
  <component
    :is="as"
    class="uppercase font-subheading leading-[0] aspect-[4/5] flex justify-center items-center disabled:opacity-20 select-none"
    :class="[
      valid === true
        ? 'bg-theme-green text-black'
        : valid === false
          ? 'bg-theme-red text-black'
          : 'bg-foreground text-background',
      {
        sm: 'w-5 h-6 text-xl rounded-sm',
        md: `w-full ${letter_tile_font_size} rounded-md`,
      }[size],
      $props.class,
    ]"
    :disabled
    :aria-disabled="disabled"
    @click="(e: any) => $emit('click', e)"
  >
    <span class="translate-y-[0.05em]">
      <slot />
    </span>
  </component>
</template>
