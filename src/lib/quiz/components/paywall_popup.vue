<script setup lang="ts">
import { useTimeoutFn } from "@vueuse/core";
import { link } from "astro-typed-links/link";
import { computed, ref } from "vue";
import type { QuizPaywall } from "~/lib/quiz/usecases/get_quiz_paywall";
import CloseIcon from "~icons/sqt/close";

const props = defineProps<{
  paywall: QuizPaywall;
}>();

const show = ref(false);

useTimeoutFn(() => {
  show.value = true;
}, 1000);

const close = () => {
  show.value = false;
};

const title = computed(() => {
  switch (props.paywall.remaining_quiz_reads) {
    case 3:
      return "This is your third last<br/>quiz with all 25 questions";
    case 2:
      return "This is your second last<br/>quiz with all 25 questions";
    case 1:
      return "This is your last quiz<br/>with all 25 questions";
    default:
      return "";
  }
});
</script>

<template>
  <div
    class="fixed bottom-0 left-0 right-0 z-50 transform overflow-hidden transition duration-300 ease-in-out lg:left-auto lg:max-w-3xl"
    :class="[show ? 'translate-y-0' : 'translate-y-full']"
  >
    <div
      class="bg-background-alt rounded-t-3xl p-4 text-notice-text lg:max-w-[24rem] border-l-2 border-t-2 border-background"
    >
      <div class="support-content pt-8 text-center text-foreground">
        <button
          class="button button-primary button-icon p-1.5 absolute right-2 top-2"
          @click="close"
        >
          <CloseIcon class="h-6 w-6" />
        </button>
        <h2 class="font-heading text-3xl px-5" v-html="title"></h2>
        <div class="w mt-4 space-y-4 text-base px-4">
          <p>
            Upgrade to premium to enjoy full access to our quizzes and puzzles.
          </p>
          <p>
            If you don't upgrade you will still be able to play the first 10
            questions of every quiz.
          </p>
        </div>
        <a
          :href="link('/premium/')"
          class="button button-primary text-lg mx-auto mt-4"
          >Upgrade to premium</a
        >
      </div>
    </div>
  </div>
</template>

<style scoped>
.support-content {
  padding-bottom: calc(2rem + env(safe-area-inset-bottom));
}
</style>
