<script setup lang="ts">
import {
  DialogContent,
  DialogOverlay,
  DialogPortal,
  useEmitAsProps,
  type DialogContentEmits,
  type DialogContentProps,
} from "radix-vue";
import { computed, ref } from "vue";
import { compose_animations } from "../../animations";

const props = withDefaults(
  defineProps<
    DialogContentProps & {
      dismissable?: boolean;
      class?: string;
      z_index?: number;
    }
  >(),
  { dismissable: true, zIndex: 50 }
);
const emits = defineEmits<DialogContentEmits>();

const emits_as_props = useEmitAsProps(emits);

const attrs = computed(() => {
  const { class: class_name, ...rest } = props;

  return { class: class_name, rest };
});

const overflow = ref(false);
</script>

<template>
  <DialogPortal>
    <Transition v-bind="compose_animations(['base', 'fade'])">
      <DialogOverlay
        class="fixed inset-0 bg-black/80 z-50"
        :style="{ zIndex: z_index }"
      >
        <div
          :class="[
            'fixed inset-0 grid place-items-end sm:place-items-center',
            overflow ? 'overflow-y-auto' : 'overflow-y-hidden',
          ]"
          :style="{ zIndex: z_index }"
        >
          <Transition
            v-bind="
              compose_animations(['base'], {
                enter: 'transition-transform',
                leave: 'transition-transform',
                enter_from: 'translate-y-[--enter-y]',
                enter_to: '',
                leave_from: '',
                leave_to: 'translate-y-[--enter-y]',
              })
            "
            appear
            @before-enter="overflow = false"
            @after-enter="overflow = true"
            @before-leave="overflow = false"
          >
            <DialogContent
              :class="[
                'focus:outline-none w-full sm:max-w-md sm:mx-auto rounded-t-2xl sm:rounded-2xl text-foreground',
                'relative gap-4 bg-background-alt pt-4 px-4 pb-safe-offset-4 sm:p-6 shadow-lg inset-x-0 bottom-0 sm:inset-auto sm:bottom-auto',
                '[--enter-y:100%] sm:[--enter-y:0px]',
                attrs.class,
              ]"
              v-bind="{ ...attrs.rest, ...emits_as_props }"
              :aria-describedby="undefined"
              @escape-key-down="
                (e) => {
                  if (!dismissable) {
                    e.preventDefault();
                  }
                  emits_as_props.onEscapeKeyDown(e);
                }
              "
              @pointer-down-outside="
                (e) => {
                  if (!dismissable) {
                    e.preventDefault();
                  }
                  emits_as_props.onPointerDownOutside(e);
                }
              "
            >
              <slot />
            </DialogContent>
          </Transition>
        </div>
      </DialogOverlay>
    </Transition>
  </DialogPortal>
</template>
