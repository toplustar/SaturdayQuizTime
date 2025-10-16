<script setup lang="ts">
import { Tabs } from "~/lib/core/components/ui/tabs";
import CloseIcon from "~icons/sqt/close";
import { INPUT_NUMBERS } from "../constants";
import type { InputMode } from "../types";

const modes = ["normal", "candidate"] satisfies Array<InputMode>;

defineProps<{
  number_counts: Record<number, number>;
  current_mode: InputMode;
  can_undo: boolean;
}>();

defineEmits<{
  input_number: [value: number];
  clear_cell: [];
  toggle_mode: [];
  undo: [];
}>();
</script>

<template>
  <Tabs
    :model-value="current_mode"
    @update:model-value="() => $emit('toggle_mode')"
  >
    <div class="flex justify-between gap-x-5 lg:gap-x-2.5">
      <Tabs.List
        label="Choose the input mode"
        class="grid grid-cols-2 dark:border-theme-beige grow"
      >
        <Tabs.Trigger
          v-for="mode in modes"
          :key="mode"
          :value="mode"
          class="font-subheading uppercase text-sm dark:data-[active=true]:bg-theme-beige dark:data-[active=false]:text-theme-beige"
        >
          {{ mode }}
        </Tabs.Trigger>
      </Tabs.List>
      <div class="flex justify-center">
        <button
          class="button button-primary text-sm dark:bg-theme-beige"
          :disabled="!can_undo"
          @click="$emit('undo')"
        >
          Undo
        </button>
      </div>
    </div>
    <Tabs.Content :value="current_mode">
      <div class="grid grid-cols-5 gap-1 mt-5 lg:grid-cols-3">
        <button
          v-for="n in INPUT_NUMBERS"
          :key="n"
          role="button"
          class="flex items-center justify-center aspect-square font-puzzle-mono bg-background text-foreground rounded-md cursor-pointer transition-opacity duration-100 ease-in-out focus:z-10 disabled:opacity-50"
          :disabled="number_counts[n] >= 9"
          @click="$emit('input_number', n)"
        >
          <span
            class="translate-y-0.5 text-foreground dark:text-theme-beige transition-[font-size,line-height] duration-100 ease-in-out"
            :class="{
              'text-3xl': current_mode === 'normal',
              'text-md': current_mode === 'candidate',
            }"
            >{{ n }}</span
          >
        </button>
        <button
          role="button"
          class="flex items-center justify-center aspect-square font-puzzle-mono text-4xl bg-background text-foreground rounded-md cursor-pointer dark:text-theme-beige lg:col-span-3 lg:aspect-[3.5/1] focus:z-10"
          @click="$emit('clear_cell')"
        >
          <span><CloseIcon class="h-6 w-6" /></span>
        </button>
      </div>
    </Tabs.Content>
  </Tabs>
</template>
