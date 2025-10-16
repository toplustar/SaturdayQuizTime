<script setup lang="ts">
import {
  breakpointsTailwind,
  useBreakpoints,
  useIntersectionObserver,
} from "@vueuse/core";
import { ref, watch } from "vue";

defineProps<{
  name: string;
}>();

const target_is_visible = ref(false);
const el = ref<HTMLDivElement | null>(null);
const { resume, pause } = useIntersectionObserver(
  el,
  ([{ isIntersecting }]) => {
    target_is_visible.value = isIntersecting;
  },
  {
    immediate: false,
    rootMargin: "0% 0% -75% 0%",
    threshold: 0.1,
  }
);

const breakpoints = useBreakpoints(breakpointsTailwind);

const breakpoint_reached = breakpoints.greaterOrEqual("md");
watch(
  breakpoint_reached,
  (reached) => {
    if (reached) {
      pause();
    } else {
      resume();
    }
  },
  { immediate: true }
);
</script>

<template>
  <div
    ref="el"
    class="-mt-6 overflow-hidden rounded-t-3xl bg-background pb-10 md:grid md:grid-cols-2 md:gap-2 md:py-10 lg:col-span-8 lg:grid-cols-2 lg:gap-10"
  >
    <slot />
  </div>
  <div
    class="z-10 fixed top-0 left-0 right-0 h-14 bg-accent rounded-b-3xl px-4 transition-all duration-300 ease-in-out md:hidden flex items-center justify-start"
    :class="[
      target_is_visible ? '-translate-y-px' : '-translate-y-[calc(100%+10px)]',
    ]"
  >
    <h2
      class="font-heading text-xl text-utility-black max-w-[80%] leading-[1] text-balance"
    >
      {{ name }}
    </h2>
  </div>
</template>
