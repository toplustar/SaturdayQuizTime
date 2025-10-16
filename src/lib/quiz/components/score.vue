<script setup lang="ts">
import { useMutation } from "@tanstack/vue-query";
import { useTimeout } from "@vueuse/core";
import { computed } from "vue";
import { user_share } from "~/lib/core/composables/use_share";
import { use_quiz_store } from "~/lib/quiz/client/quiz_store";
import { mixpanel_store } from "~/lib/tracking/client/mp";
import { events_data, to_client_event } from "~/lib/tracking/mixpanel_events";
import ScoreRing from "./score_ring.vue";

const props = withDefaults(
  defineProps<{
    color: string;
    today_average: number;
    show_last_week_score?: boolean;
    last_week_score: number | null;
    is_premium: boolean;
    title: string;
    id: string;
    is_select?: boolean;
  }>(),
  {
    show_last_week_score: true,
  }
);

const { data: quiz, submit_score: submit_quiz_score } = use_quiz_store();
const questions_remaining = computed(() =>
  quiz.value.questions.some((e) => e === null)
);
const percentage = computed(() => quiz.value.percentage);

const progress = computed(() => {
  if (props.last_week_score === null) {
    return {
      value: "-",
      label: "Last week",
    };
  }
  const diff = quiz.value.score - props.last_week_score;
  if (diff > 0) {
    return {
      value: `+${diff}`,
      label: "Since last week",
    };
  }
  if (diff < 0) {
    return {
      value: `-${Math.abs(diff)}`,
      label: "Since last week",
    };
  }
  return {
    value: "0",
    label: "Since last week",
  };
});

const { ready, start } = useTimeout(2000, { controls: true, immediate: false });

const share_text = computed(() => {
  let text = "";
  if (props.is_select) {
    text = `Sat Quiz ${props.title} ${quiz.value.score}/${quiz.value.questions.length}\n\n`;
  } else {
    text = `Sat Quiz Time #${props.id} ${quiz.value.score}/${quiz.value.questions.length}\n${props.title}\n\n`;
  }

  for (let i = 0; i < quiz.value.questions.length; i++) {
    const value = quiz.value.questions[i];
    if (value === true) {
      text += "✅";
    } else {
      text += "⚫";
    }
    if ((i + 1) % 5 === 0) {
      text += "\n";
    }
  }

  return text;
});

const { share } = user_share({
  text: share_text,
  on_copy() {
    start();
  },
  on_share() {
    mixpanel_store.track(...to_client_event(events_data.share_score()));
  },
});

const { mutate: submit_score, isPending } = useMutation({
  mutationFn: async () => {
    await submit_quiz_score();
  },
  onError: (error) => {
    // TODO: show toast
    alert(`An error occured: ${error.message}`);
  },
});

const status = computed(() =>
  quiz.value.submitted
    ? null
    : props.is_premium
      ? questions_remaining.value
        ? "Reveal all questions to submit your score!"
        : "Submit your score to appear on the leaderboard!"
      : "Only premium members can save their score to appear on the leaderboard."
);
</script>

<template>
  <div
    class="rounded-t-3xl lg:rounded-b-3xl order-2 lg:order-none shrink-0 -mt-6 lg:mt-0 pb-12 lg:pb-4 p-4 bg-accent text-accent-contrast"
    :style="{
      '--accent-color': `var(--color-theme-${color})`,
    }"
  >
    <div class="flex flex-col md:flex-row-reverse items-center gap-2">
      <div class="relative shrink-0">
        <ScoreRing
          :radius="100"
          :progress="percentage"
          :stroke="16"
          bg_class="fill-transparent"
          stroke_outline_class="opacity-10 stroke-accent-contrast"
          stroke_class="stroke-accent-contrast"
          :stroke_inset="12"
        />
        <div
          class="absolute inset-0 circle-with-text flex aspect-square w-full h-full items-center justify-center rounded-full font-heading text-center"
        >
          <div>
            <div class="-translate-y-px text-8xl transition-opacity">
              {{ quiz.score }}
            </div>
            <div class="font-subheading text-sm uppercase tracking-normal mt-2">
              out of {{ quiz.questions.length }}
            </div>
          </div>
        </div>
      </div>
      <div class="flex-1 flex flex-col">
        <h2 class="font-heading text-4xl text-center">Your score</h2>
        <div
          class="gap-4 mt-6 grid"
          :class="[show_last_week_score ? 'grid-cols-2' : 'grid-cols-1']"
        >
          <div v-show="show_last_week_score" class="w-full text-center">
            <h3 class="font-heading text-2xl tabular-nums">
              {{ progress.value }}
            </h3>
            <p class="mt-2 font-subheading leading-none">
              {{ progress.label }}
            </p>
          </div>
          <div class="w-full text-center">
            <h3 class="font-heading text-2xl tabular-nums">
              {{ Math.round(today_average) }}
            </h3>
            <p class="mt-2 font-subheading leading-none">Today's average</p>
          </div>
        </div>
      </div>
    </div>
    <div class="flex justify-between gap-2 text-lg mt-6">
      <button
        :disabled="
          !is_premium ||
          !quiz.can_submit_score ||
          quiz.submitted ||
          questions_remaining
        "
        class="button button-accent-contrast w-full text-lg disabled:opacity-50"
        @click="() => submit_score()"
      >
        {{ quiz.submitted ? (isPending ? "Saving..." : "Saved!") : "Save" }}
      </button>
      <button
        :disabled="!ready"
        class="button button-accent-contrast-outline w-full text-lg"
        @click="share"
      >
        {{ ready ? "Share" : "Copied!" }}
      </button>
    </div>
    <p v-if="status" class="mt-4 text-center font-subheading text-sm">
      {{ status }}
    </p>
  </div>
</template>
