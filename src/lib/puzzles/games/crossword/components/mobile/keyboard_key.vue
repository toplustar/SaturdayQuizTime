<script setup lang="ts">
withDefaults(
  defineProps<{
    large?: boolean;
    active?: boolean;
  }>(),
  { large: false, active: false }
);

defineEmits<{
  click: [];
}>();
</script>

<template>
  <button
    :class="[
      'h-12 flex justify-center items-center font-puzzle-medium text-xl sm:text-2xl rounded-lg transition-colors border active:translate-y-0.5 disabled:opacity-50',
      large ? 'col-span-3' : 'col-span-2',
      active
        ? 'bg-foreground text-background hover:bg-foreground/80 disabled:hover:text-background border-background/5'
        : 'bg-background-alt text-foreground hover:bg-foreground/20 disabled:hover:text-foreground border-foreground/5',
    ]"
    @click="$emit('click')"
  >
    <slot />
  </button>
</template>
