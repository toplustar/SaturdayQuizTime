<script setup lang="ts">
import { md_to_html } from "~/lib/core/markdown";
import { use_current_clue } from "../composables/use_current_clue";
import CurrentClueReadout from "./current_clue_readout.vue";

const current_clue = use_current_clue();
</script>

<template>
  <div
    class="hidden bg-background-alt p-2 min-h-14 mb-4 rounded lg:flex items-center gap-2 shrink-0"
  >
    <div
      :class="[
        'relative aspect-square shrink-0 w-10 font-bold text-lg flex items-center justify-center rounded-full leading-none font-heading',
        'bg-foreground text-background transition-colors',
      ]"
    >
      {{ current_clue.index + current_clue.direction[0] }}
    </div>
    <div
      class="relative text-lg flex-1 h-full flex items-center justify-between leading-[1] gap-2"
    >
      <div v-html="md_to_html(current_clue.text)"></div>
      <div class="p-2 rounded-md bg-background text-foreground">
        <div class="h-6 w-full max-w-40">
          <CurrentClueReadout />
        </div>
      </div>
    </div>
  </div>
</template>
