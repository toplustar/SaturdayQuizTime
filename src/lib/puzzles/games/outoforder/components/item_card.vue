<script setup lang="ts">
import { computed, ref, watch } from "vue";
import Dnd, {
  apply_transform,
  remove_transform,
  sleep,
} from "../../../components/dnd.vue";
import { use_draggable, use_droppable } from "../../../composables/use_dnd";
import { ANIMATION_DELAY, ANIMATION_DURATION } from "../constants";
import type { Context, Item } from "../machine";

const props = defineProps<{
  item: Item;
  index: number;
  context: Context;
}>();

const emit = defineEmits<{
  swap: [payload: { from: number; to: number }];
}>();

interface Data {
  index: number;
}

const el = ref<HTMLElement | null>(null);
const disabled = computed(
  () => props.context.ended || props.item.revealed !== "none"
);

const { hovered, clickable } = use_droppable<Data>(el, {
  disabled: () => disabled.value,
  on_drop: async ({ data, disable_all, enable_all }) => {
    disable_all();

    emit("swap", { from: data.index, to: props.index });

    await sleep(ANIMATION_DURATION);
    enable_all();
  },
});
const { dragged, clicked } = use_draggable<Data>(el, {
  disabled: () => disabled.value,
  data: () => ({ index: props.index }),
  on_swap_failed: async ({
    position,
    disable_all,
    enable_all,
    motion_reduced,
  }) => {
    if (motion_reduced) {
      return;
    }

    disable_all();

    apply_transform(el.value!, {
      translate_x: `${-position.x}px`,
      translate_y: `${-position.y}px`,
      duration: `${ANIMATION_DURATION}ms`,
    });

    await sleep(ANIMATION_DURATION);

    remove_transform(el.value!);

    enable_all();
  },
});
const active = computed(() => dragged.value || clicked.value);

const SHAKE_DURATION = 500;

const use_shake = () => {
  const shake = ref(false);

  watch(
    () => props.context.guesses_remaining,
    () => {
      if (props.item.correct || props.item.revealed !== "none") {
        return;
      }

      const { guesses } = props.context;

      if (guesses.length === 1) {
        if (guesses[0].every((e) => !e.correct)) {
          shake.value = true;
        }
        return;
      }

      // At this point we always have the latest guess
      const new_guess = props.context.guesses.at(-1)!.filter((e) => e.correct);
      const old_guess = props.context.guesses.at(-2)!.filter((e) => e.correct);

      if (old_guess.length === new_guess.length) {
        shake.value = true;
      }
    }
  );

  watch(shake, (value) => {
    if (value) {
      setTimeout(() => {
        shake.value = false;
      }, SHAKE_DURATION);
    }
  });

  return computed(() => shake.value);
};

const shake = use_shake();

const use_transition_delay = () => {
  const delay = ref<number | null>(null);

  const set_delay = (arr: Array<{ position: number }>) => {
    const index = arr.findIndex((e) => e.position === props.item.position);
    delay.value = index * ANIMATION_DELAY;
  };

  watch(
    () => props.item.revealed,
    (revealed) => {
      if (revealed === "none" || delay.value !== null) {
        return;
      }

      if (revealed === "found") {
        const { guesses } = props.context;

        if (guesses.length === 1) {
          set_delay(guesses[0].filter((e) => e.correct));
          return;
        }

        const old_guess = guesses.at(-2)!;
        const new_guess = guesses.at(-1)!;
        const diff = new_guess.map((item, i) => {
          const old_item = old_guess[i];
          if (old_item.correct) {
            return {
              ...item,
              correct: false,
            };
          }
          return item;
        });
        set_delay(diff.filter((e) => e.correct));
        return;
      }

      set_delay(props.context.items.filter((e) => e.revealed === "end"));
    }
  );

  return computed(() => {
    if (delay.value !== null) {
      return `${delay.value}ms`;
    }
    return undefined;
  });
};

const transition_delay = use_transition_delay();
</script>

<template>
  <Dnd
    :label="`${item.value} is in position ${index + 1}`"
    :active
    :disabled
    @mounted="(element) => (el = element)"
  >
    <div
      :class="[
        'flippable relative transition-all h-10 md-mb-dn:h-[44px] select-none',
        item.revealed !== 'none'
          ? '[transform:rotateX(180deg)] duration-1000'
          : 'duration-300',

        active && 'scale-105',
        shake && 'shake',
      ]"
      :style="{
        transitionDelay: transition_delay,
        '--shake-animation-duration': `${SHAKE_DURATION}ms`,
      }"
    >
      <div
        :class="[
          'flippable__face  flex items-center justify-center p-2 h-10 md-mb-dn:h-[44px] rounded-full font-subheading uppercase transition-colors border-2 border-dashed',
          hovered || clickable
            ? 'bg-background-alt border-foreground text-foreground'
            : 'border-transparent bg-theme-beige text-utility-black',
          active && 'bg-theme-gold',
        ]"
      >
        <h2
          :class="[
            'text-center leading-[1] text-balance',
            item.name.length >= 30 ? 'text-sm' : 'text-base',
          ]"
        >
          {{ item.name }}
        </h2>
      </div>
      <div
        :class="[
          'flippable__face flex items-center justify-center p-2 h-10 md-mb-dn:h-[44px] rounded-full font-subheading [transform:rotateX(180deg)]',
          item.correct
            ? 'bg-theme-green text-utility-black'
            : 'bg-theme-red text-utility-black',
        ]"
      >
        <span
          class="bg-foreground text-background px-2 py-0.5 rounded-full absolute top-0 left-[50%] transform -translate-x-1/2 -translate-y-1/2 md-mb-dn:-translate-y-1/4 z-10 md-mb-dn:text-sm inline-block whitespace-nowrap"
          >{{ item.value }}</span
        >
        <h2
          :class="[
            'text-center uppercase translate-y-1 leading-[1] text-balance',
            item.name.length >= 30 ? 'text-sm' : 'text-base md-mb-dn:text-sm',
          ]"
        >
          {{ item.name }}
        </h2>
      </div>
    </div>
  </Dnd>
</template>

<style scoped>
.shake {
  animation: shake var(--shake-animation-duration) ease-in-out;
}

@keyframes shake {
  0% {
    transform: translateX(0);
  }
  25% {
    transform: translateX(-5px);
  }
  50% {
    transform: translateX(5px);
  }
  75% {
    transform: translateX(-5px);
  }
  100% {
    transform: translateX(0);
  }
}
</style>
