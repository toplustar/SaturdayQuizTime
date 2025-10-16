import type { DragOptions } from "@neodrag/vanilla";
import { useEventListener, useMediaQuery } from "@vueuse/core";
import {
  computed,
  nextTick,
  onMounted,
  onUnmounted,
  ref,
  toValue,
  watch,
  type MaybeRefOrGetter,
  type Ref,
} from "vue";
import { use_neodrag } from "./use_neodrag";

interface Context {
  enable_all: () => void;
  disable_all: () => void;
  motion_reduced: boolean;
}

type OnDrop<TData> = (
  props: Context & {
    data: TData;
    draggable_el: HTMLElement;
    position: { x: number; y: number };
  }
) => void | Promise<void>;

const droppables = ref<
  Map<
    HTMLElement,
    {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      on_drop: OnDrop<any>;
      hovered: boolean;
      rect: DOMRect | null;
      disabled: boolean;
    }
  >
>(new Map());

const draggables = ref<
  Map<
    HTMLElement,
    {
      selected: boolean;
      disabled: boolean;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      data: any;
      position: { x: number; y: number };
      on_drag_start?: () => void;
      on_drag_end?: () => void;
    }
  >
>(new Map());

const context: Omit<Context, "motion_reduced"> = {
  enable_all: () => {
    for (const data of draggables.value.values()) {
      data.disabled = false;
    }
  },
  disable_all: () => {
    for (const data of draggables.value.values()) {
      data.disabled = true;
    }
  },
};

export const use_motion_reduced = () => {
  return useMediaQuery("(prefers-reduced-motion: reduce)");
};

export const use_droppable = <TData>(
  el: Ref<HTMLElement | null>,
  opts: { on_drop: OnDrop<TData>; disabled?: () => boolean }
) => {
  const motion_reduced = use_motion_reduced();

  onMounted(() => {
    if (el.value && !droppables.value.has(el.value)) {
      droppables.value.set(el.value, {
        on_drop: opts.on_drop,
        hovered: false,
        rect: null,
        disabled: toValue(opts.disabled) ?? false,
      });
    }
  });

  watch(
    () => toValue(opts.disabled) ?? false,
    (disabled) => {
      if (el.value) {
        droppables.value.get(el.value)!.disabled = disabled;
      }
    }
  );

  onUnmounted(() => {
    if (el.value) {
      droppables.value.delete(el.value);
    }
  });

  useEventListener(
    () => el.value,
    "click",
    async () => {
      const related_draggable = draggables.value.get(el.value!);
      if (related_draggable) {
        if (
          Math.abs(related_draggable.position.x) > 10 ||
          Math.abs(related_draggable.position.y) > 10
        ) {
          return;
        }
      }

      const all_draggables = Array.from(draggables.value.entries());

      if (all_draggables.every(([, data]) => !data.selected)) {
        if (related_draggable) {
          related_draggable.selected = true;
        }
        related_draggable?.on_drag_start?.();
        return;
      }

      if (related_draggable?.selected) {
        related_draggable.selected = false;
        related_draggable?.on_drag_end?.();
        return;
      }

      const other_draggable = all_draggables.find(([, data]) => data.selected)!;
      other_draggable[1].selected = true;
      await droppables.value.get(el.value!)!.on_drop({
        ...context,
        data: toValue(other_draggable[1].data),
        draggable_el: other_draggable[0],
        position: related_draggable?.position ?? { x: 0, y: 0 },
        motion_reduced: motion_reduced.value,
      });
      if (related_draggable) {
        related_draggable.selected = false;
      }
      other_draggable[1].selected = false;
      related_draggable?.on_drag_end?.();
    }
  );

  return {
    hovered: computed<boolean>(
      () => !!el.value && (droppables.value.get(el.value)?.hovered ?? false)
    ),
    clickable: computed<boolean>(
      () =>
        !!el.value &&
        !!Array.from(draggables.value.entries()).find(
          ([element, data]) => element !== el.value && data.selected
        )
    ),
  };
};

export const use_draggable = <TData>(
  el: Ref<HTMLElement | null>,
  opts: {
    data: MaybeRefOrGetter<TData>;
    disabled?: () => boolean;
    on_drag_start?: () => void;
    on_drag_end?: () => void;
    on_swap_failed: (
      props: Context & {
        position: {
          x: number;
          y: number;
        };
      }
    ) => void | Promise<void>;
  }
) => {
  const motion_reduced = use_motion_reduced();

  onMounted(() => {
    if (el.value && !draggables.value.has(el.value)) {
      draggables.value.set(el.value, {
        selected: false,
        disabled: false,
        data: opts.data,
        position: { x: 0, y: 0 },
        on_drag_start: opts.on_drag_start,
        on_drag_end: opts.on_drag_end,
      });
    }
  });

  onUnmounted(() => {
    if (el.value) {
      draggables.value.delete(el.value);
    }
  });

  const dragging = ref(false);

  const draggable_disabled = computed<boolean>(() => {
    if (!el.value) {
      return false;
    }
    return draggables.value.get(el.value)?.disabled ?? false;
  });

  const disabled = computed<boolean>(() => {
    if (
      Array.from(draggables.value.values()).findIndex(
        (data) => data.selected
      ) !== -1
    ) {
      return true;
    }
    if (toValue(opts.disabled)) {
      return true;
    }
    return draggable_disabled.value;
  });

  watch(disabled, (disabled) => {
    options.value.disabled = disabled;
  });

  const options = ref<DragOptions & Pick<Required<DragOptions>, "position">>({
    bounds: "body",
    disabled: disabled.value,
    position: { x: 0, y: 0 },
    transform: ({ offsetX, offsetY }) =>
      // the 1px z enables GPU acceleration
      `translate3d(${offsetX}px, ${offsetY}px, 1px)`,
    onDragStart: async () => {
      opts.on_drag_start?.();
      dragging.value = true;
      await nextTick();
      for (const [element, data] of droppables.value.entries()) {
        if (element === el.value || data.disabled) {
          continue;
        }
        data.rect = element.getBoundingClientRect();
      }
    },
    onDrag: ({ offsetX, offsetY }) => {
      options.value.position = {
        x: offsetX,
        y: offsetY,
      };

      const rect = el.value!.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;

      let set = false;
      for (const data of droppables.value.values()) {
        data.hovered = false;
        if (set || !data.rect || data.disabled) {
          continue;
        }
        if (
          x >= data.rect.left &&
          x <= data.rect.right &&
          y >= data.rect.top &&
          y <= data.rect.bottom
        ) {
          data.hovered = true;
          set = true;
          continue;
        }
      }
    },
    onDragEnd: async () => {
      opts.on_drag_end?.();
      dragging.value = false;

      let animate_back = true;
      for (const data of droppables.value.values()) {
        if (data.hovered) {
          data.hovered = false;
          await data.on_drop({
            ...context,
            data: toValue(opts.data),
            draggable_el: el.value!,
            position: options.value.position,
            motion_reduced: motion_reduced.value,
          });
          animate_back = false;
          el.value!.focus();
        }
        data.rect = null;
      }

      if (animate_back) {
        await opts.on_swap_failed({
          ...context,
          position: options.value.position,
          motion_reduced: motion_reduced.value,
        });
      }
      options.value.position = { x: 0, y: 0 };
    },
  });

  watch(
    () => options.value.position,
    (position) => {
      if (el.value) {
        draggables.value.get(el.value)!.position = position;
      }
    },
    { deep: true }
  );

  use_neodrag(el, options);

  return {
    dragged: computed(() => dragging.value),
    clicked: computed<boolean>(
      () => !!el.value && (draggables.value.get(el.value)?.selected ?? false)
    ),
  };
};
