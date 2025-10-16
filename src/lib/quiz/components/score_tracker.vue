<script setup lang="ts">
import { useIntersectionObserver, useMounted } from "@vueuse/core";
import { computed, ref, watch } from "vue";
import { use_quiz_store } from "~/lib/quiz/client/quiz_store";
import CategorySweepNotification from "~/lib/quiz/components/category_sweep_notification.vue";
import { mixpanel_store } from "~/lib/tracking/client/mp";
import { events_data, to_client_event } from "~/lib/tracking/mixpanel_events";
import ScoreRing from "./score_ring.vue";

const props = defineProps<{
  edition: string;
}>();

const target_is_visible = ref(false);
const el = ref<HTMLDivElement | null>(null);
const anchor = ref<HTMLDivElement | null>(null);
const reached_milestone = ref(false);
const show_notification = ref(false);

useIntersectionObserver(
  el,
  ([{ isIntersecting }]) => {
    target_is_visible.value = isIntersecting;
  },
  {
    root: null,
    rootMargin: "0px 0px -100% 0px",
    threshold: [0],
  }
);

useIntersectionObserver(
  anchor,
  ([{ isIntersecting, boundingClientRect }]) => {
    const viewport_height =
      window.innerHeight || document.documentElement.clientHeight;
    const is_in_viewport =
      boundingClientRect.top >= 0 && boundingClientRect.top < viewport_height;
    if (is_in_viewport) {
      if (isIntersecting) {
        target_is_visible.value = false;
      } else {
        target_is_visible.value = true;
      }
    }
  },
  {
    root: null,
    rootMargin: "0px 0px -200px 0px",
    threshold: [0],
  }
);

const mounted = useMounted();
const { data: quiz } = use_quiz_store();

const category_sets = computed(() => {
  const quiz_questions = quiz.value.questions; // Assuming `quiz.questions` is an array of all questions.
  const questions_per_category = 5;

  const grouped_questions = [];
  for (let i = 0; i < quiz_questions.length; i += questions_per_category) {
    grouped_questions.push(quiz_questions.slice(i, i + questions_per_category));
  }

  const result: Record<
    number,
    { sweep: boolean; questions: Array<boolean | null> }
  > = {};

  grouped_questions.forEach((group, index) => {
    const category_id = index + 1;

    result[category_id] = {
      sweep: group.every((question) => question === true), // Check if all answers are true
      questions: group,
    };
  });

  return result;
});

watch(
  category_sets,
  (
    newCategories,
    oldCategories: Record<
      number,
      { sweep: boolean; questions: Array<boolean | null> }
    >
  ) => {
    if (!oldCategories) {
      // No previous value to compare with (initial state)
      return;
    }

    if (!navigator.userActivation.hasBeenActive) {
      return;
    }

    for (const [category_id, new_category] of Object.entries(newCategories)) {
      const numeric_category_id = Number(category_id);
      const old_category = oldCategories[numeric_category_id];

      if (old_category && !old_category.sweep && new_category.sweep) {
        setTimeout(() => {
          show_notification.value = true;
        }, 200);

        setTimeout(() => {
          show_notification.value = false;
        }, 2200);
      }
    }
  },
  { deep: true, immediate: false }
);

// TODO: remove or move to server, this is temporary
//watch quiz.score
watch(
  () => quiz.value.questions,
  (questions) => {
    const total_removed = questions.filter((q) => q !== null).length;
    if (total_removed >= 10 && !reached_milestone.value) {
      mixpanel_store.track(
        ...to_client_event(
          events_data.play_quiz({
            edition: props.edition,
          })
        )
      );
      reached_milestone.value = true;
    }
  }
);
</script>

<template>
  <div ref="el">
    <slot />
  </div>
  <div ref="anchor"></div>
  <div
    v-if="mounted"
    class="pointer-events-none fixed right-0 top-0 pr-4 pt-2 transition-all duration-300 ease-in-out z-20"
    :class="[
      target_is_visible && quiz.score > 0
        ? 'translate-y-0'
        : '-translate-y-[200%]',
    ]"
  >
    <div class="relative rounded-full">
      <div class="w-10 h-10 rounded-full">
        <ScoreRing
          class="absolute inset-0 w-full h-full"
          :radius="22.5"
          :progress="quiz.percentage"
          :stroke="3"
          bg_class="fill-foreground"
          stroke_class="stroke-background"
          :stroke_inset="4"
          stroke_outline_class="hidden"
        />
        <div
          class="text-background circle-with-text flex aspect-square absolute inset-0 w-full h-full items-center justify-center rounded-full font-heading text-xl"
        >
          <span class="-translate-y-px">{{ quiz.score }}</span>
        </div>
      </div>
    </div>
    <CategorySweepNotification :show="show_notification" />
  </div>
</template>
