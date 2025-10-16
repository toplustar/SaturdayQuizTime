<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { type Tile } from "../types";

const props = defineProps<{
  tile: Tile;
  tiles: Array<Tile>;
}>();

const emit = defineEmits<{
  select: [key: string];
}>();

const PULSE_DURATION = 150;
const HIDE_DURATION = 2000;

const use_tile_effects = () => {
  const pulse = ref(false);
  const animate_hide = ref(false);
  const hide = ref(props.tile.hide);

  watch(
    () => props.tile.selected,
    () => {
      pulse.value = true;
    }
  );

  watch(
    () => props.tile.hide,
    () => {
      animate_hide.value = true;
      setTimeout(() => {
        animate_hide.value = false;
        hide.value = true;
      }, HIDE_DURATION);
    }
  );

  // Reset the shake effect after the duration
  watch(pulse, (value) => {
    if (value) {
      setTimeout(() => {
        pulse.value = false;
      }, PULSE_DURATION);
    }
  });

  watch(pulse, (value) => {
    if (value) {
      setTimeout(() => {
        pulse.value = false;
      }, PULSE_DURATION);
    }
  });

  return {
    pulse: computed(() => pulse.value),
    animate_hide: computed(() => animate_hide.value),
    hide: computed(() => hide.value),
  };
};

const { pulse, animate_hide, hide } = use_tile_effects();

const toggle_select = () => {
  if (props.tile.hide) {
    return;
  }
  emit("select", props.tile.key);
};
</script>

<template>
  <button
    :disabled="tile.hide"
    class="relative select-none aspect-square md-mb-dn:aspect-[unset] md-mb-dn:h-[44px] focus:z-10 rounded-lg"
    :aria-label="`${tile.label}${tile.selected ? '(selected)' : tile.hide ? '(found)' : ''}`"
    @click="toggle_select"
  >
    <div
      :class="[
        'w-full h-full rounded-[inherit] flex justify-center items-center py-2 px-1 lg:p-2 transition-all duration-150 ease-in-out',
        tile.selected
          ? 'bg-theme-gold dark:bg-opacity-30'
          : 'bg-background-alt',
        pulse && 'transform scale-110',
        animate_hide && 'bg-theme-green text-utility-black animate-hide',
        tile.show_hint &&
          'outline-2 outline-theme-foreground dark:outline-theme-yellow outline-dotted -outline-offset-2',
        hide && 'hidden',
      ]"
      :style="{
        '--hide-animation-duration': `${HIDE_DURATION}ms`,
      }"
    >
      <div
        class="font-subheading uppercase leading-[0.9] text-lg md-mb-dn:text-base"
      >
        {{ tile.label }}
      </div>
    </div>
  </button>
</template>

<style scoped>
.animate-hide {
  animation: hide var(--hide-animation-duration) ease-in-out;
  animation-fill-mode: forwards;
}

@keyframes hide {
  0% {
    transform: scale(1);
  }
  60% {
    transform: scale(1); /* Scale up to 110% */
  }
  70% {
    transform: scale(1.1); /* Scale up to 110% */
  }
  100% {
    transform: scale(0); /* Scale to 0 */
  }
}
</style>
