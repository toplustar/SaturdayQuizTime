<script lang="ts">
const CSS_VARS = {
  translate_x: "--x",
  translate_y: "--y",
  duration: "--duration",
  scale: "--scale",
  translating: "--translating",
};

export const apply_transform = (
  element: HTMLElement,
  transform: Partial<Omit<typeof CSS_VARS, "translating">>
) => {
  for (const [key, value] of Object.entries(transform)) {
    if (value === undefined) {
      continue;
    }
    element.style.setProperty(CSS_VARS[key as keyof typeof CSS_VARS], value);
  }
  element.style.setProperty(CSS_VARS.translating, "9999");
};

export const remove_transform = (element: HTMLElement) => {
  for (const key of Object.values(CSS_VARS)) {
    element.style.removeProperty(key);
  }
};

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const calculate_scale_factor = (
  rect: DOMRect,
  targetRect: DOMRect
): number => {
  const width_scale = targetRect.width / rect.width;
  const height_scale = targetRect.height / rect.height;

  // Choose the smaller scale factor to ensure it fits within target dimensions
  return Math.min(width_scale, height_scale);
};
</script>

<script setup lang="ts">
import { onMounted, ref } from "vue";

withDefaults(
  defineProps<{
    active?: boolean;
    label: string;
  }>(),
  {
    active: false,
  }
);

const emit = defineEmits<{
  mounted: [element: HTMLElement];
}>();

const el = ref<HTMLElement | null>(null);

onMounted(() => {
  emit("mounted", el.value!);
});
</script>

<template>
  <button
    ref="el"
    :aria-label="label"
    class="focus:!z-10 cursor-pointer disabled:cursor-not-allowed"
    :style="{
      '--active': active ? '9999' : undefined,
      zIndex: 'var(--translating, var(--active, 0))',
    }"
  >
    <div
      :style="{
        transitionProperty: 'transform',
        transitionTimingFunction: 'cubic-bezier(0.4, 0, 0.2, 1)',
        transitionDuration: `var(${CSS_VARS.duration})`,
        transform: `translate3d(var(${CSS_VARS.translate_x}, 0), var(${CSS_VARS.translate_y}, 0), 0) scale(var(${CSS_VARS.scale}, 1))`,
        transformOrigin: 'top left',
      }"
    >
      <slot />
    </div>
  </button>
</template>
