<script setup lang="ts">
import type { LeaderboardScore } from "../usecases/get_user_leaderboard";

interface Props extends LeaderboardScore {
  position: number | null;
}

defineProps<Props>();
</script>

<template>
  <li
    :class="[
      'flex w-full items-center justify-between rounded-full bg-foreground p-1 text-background',
      score === null && 'opacity-40',
    ]"
  >
    <div class="w-6 shrink-0 text-right font-subheading uppercase tabular-nums">
      {{ position !== null ? `${position}.` : "" }}
    </div>
    <div
      class="flex-1 overflow-hidden text-ellipsis whitespace-nowrap px-2 font-subheading uppercase"
    >
      <span>
        {{ team_name }}
      </span>
      <span
        v-if="is_user"
        class="ml-1 inline-block font-body text-sm font-normal"
      >
        (You)
      </span>
    </div>

    <span
      class="circle-with-text question-number flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-background font-heading text-lg leading-none text-foreground"
    >
      <span class="-translate-y-px">{{ score ?? "-" }}</span>
    </span>
  </li>
</template>
