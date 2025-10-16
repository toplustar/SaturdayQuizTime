<script setup lang="ts">
import confetti from "canvas-confetti";
import { computed, ref, watch, type Ref } from "vue";
import { use_quiz_store } from "~/lib/quiz/client/quiz_store";
import CheckIcon from "~icons/sqt/check";

const props = defineProps<{
  index: number;
  average: number;
  answer: string;
  custom: boolean;
}>();

const { data: quiz, update_question } = use_quiz_store();
const question = computed(() =>
  props.custom
    ? (quiz.value.custom_questions[props.index] ?? null)
    : quiz.value.questions[props.index]
);

const correct = computed(() => question.value === true);
const el = ref<HTMLButtonElement | null>(null);
const disabled = computed(() => quiz.value.submitted);

const revealed = computed(() => question.value !== null);
const revealed_animation = ref(false);

watch(
  revealed,
  (value) => {
    if (value && !revealed_animation.value) {
      setTimeout(() => {
        revealed_animation.value = true;
      }, 50);
    }
  },
  { immediate: true }
);

const toggle_correct = (value: boolean) => {
  update_question(props.index, value, !props.custom);
  if (value) {
    update_position();
    confetti({
      origin: position.value,
      particleCount: 50,
      spread: 100,
      ticks: 80,
    });
  }
};

const hide_answer = () => {
  revealed_animation.value = false;
  setTimeout(() => {
    update_question(props.index, null, !props.custom);
  }, 300);
};

const { position, update_position } = use_confetti_position(el);

function use_confetti_position(el: Ref<HTMLElement | null>) {
  const x = ref(1);
  const y = ref(0.7);

  const position = computed(() => ({
    x: x.value,
    y: y.value,
  }));

  const update_position = () => {
    if (import.meta.env.SSR) {
      return;
    }
    const bounds = el.value!.getBoundingClientRect();
    const viewport_height = window.innerHeight;
    const viewport_width = window.innerWidth;

    y.value = bounds.y / viewport_height;
    x.value = bounds.x / viewport_width;
  };

  return {
    position,
    update_position,
  };
}
</script>

<template>
  <div class="mt-4 px-4">
    <div class="table table-fixed w-full">
      <div class="w-10 table-cell">
        <span
          class="circle-with-text flex aspect-square h-10 w-10 items-center justify-center rounded-full border-[3px] font-heading text-2xl"
          :class="[
            revealed
              ? 'border-accent bg-accent text-accent-contrast'
              : 'border-foreground bg-foreground text-background',
          ]"
        >
          <span class="-translate-y-px">A</span>
        </span>
      </div>

      <div class="table-cell font-body w-full px-4 align-middle font-normal">
        <button
          v-if="revealed"
          :disabled
          class="w-full font-body block min-h-[2.5rem] items-center rounded-[1.25rem] bg-accent text-utility-black px-4 py-2 text-xl font-subheading leading-[1] break-words [&_p]:break-words [&_p]:w-full text-left"
          @click="hide_answer"
          v-html="answer"
        />
        <button
          v-else
          role="button"
          :disabled
          class="font-body font-normal flex h-auto min-h-[2.5rem] w-full items-center justify-start overflow-hidden rounded-full bg-foreground py-2 px-4 text-lg text-background leading-[0] disabled:opacity-50 transition-opacity hover:opacity-75 whitespace-nowrap"
          @click="() => toggle_correct(false)"
        >
          Reveal answer
        </button>

        <div
          v-if="!custom"
          :class="[revealed ? 'opacity-100' : 'opacity-0']"
          class="font-body mt-2 px-4 text-right text-sm font-subheading duration-200 ease-in-out"
        >
          <span class="mt-2"
            >{{ Math.floor(average * 100) }}% got this correct</span
          >
        </div>
      </div>

      <div class="table-cell w-10 align-top shrink-0">
        <button
          v-if="revealed"
          ref="el"
          :disabled
          class="outline-0 flex aspect-square h-10 w-full items-center justify-center rounded-full border-[3px] font-normal outline-none duration-300 ease-in-out transition-all disabled:opacity-50"
          :class="[
            revealed_animation ? 'translate-x-0' : 'translate-x-[200%]',
            correct
              ? 'border-foreground text-background bg-foreground'
              : 'border-foreground text-foreground',
          ]"
          @click="() => toggle_correct(!correct)"
        >
          <CheckIcon v-if="correct" class="inline-block h-6 w-6" />
        </button>
      </div>
    </div>
  </div>
</template>
