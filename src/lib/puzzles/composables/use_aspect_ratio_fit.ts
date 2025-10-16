import { useElementSize } from "@vueuse/core";
import { computed, type Ref, type StyleValue } from "vue";

export const use_aspect_ratio_fit = (
  container_ref: Ref<HTMLElement | null>
) => {
  const size = useElementSize(container_ref);
  const style = computed<StyleValue>(() => {
    const is_height_bigger = size.height.value > size.width.value;

    if (is_height_bigger) {
      return {
        width: "100%",
      };
    }
    return {
      height: "100%",
      width: "min-content",
    };
  });

  return { style };
};
