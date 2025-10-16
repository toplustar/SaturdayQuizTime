import { Draggable, type DragOptions } from "@neodrag/vanilla";
import {
  onMounted,
  onUnmounted,
  toRef,
  watch,
  type MaybeRef,
  type Ref,
} from "vue";

const draggable_map = new WeakMap<HTMLElement, Draggable>();

export const use_neodrag = (
  el: Ref<HTMLElement | null>,
  raw_options?: MaybeRef<DragOptions>
) => {
  const options = toRef(raw_options);

  onMounted(() => {
    if (!el.value) {
      return;
    }
    if (draggable_map.has(el.value)) {
      return;
    }
    draggable_map.set(el.value, new Draggable(el.value, options.value));
  });

  watch(
    options,
    (options) => {
      if (!el.value) {
        return;
      }
      const draggable = draggable_map.get(el.value)!;
      if (options) {
        draggable.updateOptions(options);
      } else {
        draggable.options = {};
      }
    },
    {
      deep: true,
    }
  );

  onUnmounted(() => {
    if (!el.value) {
      return;
    }
    draggable_map.get(el.value)!.destroy();
    draggable_map.delete(el.value);
  });
};
