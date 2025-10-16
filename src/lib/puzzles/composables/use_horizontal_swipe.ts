import { useSwipe } from "@vueuse/core";
import { ref } from "vue";

export const ues_horizontal_swipe = ({
  on_previous,
  on_next,
}: {
  on_previous: () => void;
  on_next: () => void;
}) => {
  const el = ref<HTMLElement | null>(null);

  useSwipe(el, {
    onSwipeEnd(_, direction) {
      if (direction === "left") {
        on_next();
      } else if (direction === "right") {
        on_previous();
      }
    },
  });

  return el;
};
