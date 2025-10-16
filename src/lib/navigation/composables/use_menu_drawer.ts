import { createSharedComposable } from "@vueuse/core";
import { computed, ref } from "vue";

// TODO: use radix-vue instead
export const use_menu_drawer = createSharedComposable(() => {
  const is_open = ref(false);

  return {
    is_open: computed(() => is_open.value),
    open: () => {
      document.documentElement.style.overflowY = "hidden";
      is_open.value = true;
    },
    close: () => {
      document.documentElement.style.overflowY = "auto";
      is_open.value = false;
    },
  };
});
