<script setup lang="ts">
import { useScrollLock } from "@vueuse/core";
import { computed, onMounted, ref, watch } from "vue";
import {
  replay_quiz_store,
  use_quiz_store,
} from "~/lib/quiz/client/quiz_store";
import CheckIcon from "~icons/sqt/check";
import CloseIcon from "~icons/sqt/close";

const props = defineProps<{
  edition: string;
  has_replay_query_param: boolean;
}>();

const replaying = replay_quiz_store.exists(props.edition);
const { data } = use_quiz_store();
const status = computed(() => {
  if (props.has_replay_query_param || replaying) {
    return "back";
  }
  if (data.value.questions.every((q) => q === null)) {
    return "normal";
  }
  return "replayable";
});

// TODO: use radix vue instead
const show_backdrop = ref(false);
const show_content = ref(false);
const el = ref<HTMLElement | null>(null);
const is_locked = useScrollLock(el);

onMounted(() => {
  el.value = document.body;
});

watch(show_backdrop, (show) => {
  is_locked.value = show;
});

const show = () => {
  show_backdrop.value = true;
};
const hide = () => {
  show_content.value = false;
};

const replay = () => {
  window.location.assign("?replay");
};

const reset = () => {
  replay_quiz_store.reset(props.edition);
  const url = new URL(window.location.href);
  url.searchParams.delete("replay");
  window.location.assign(url.href);
};
</script>

<template>
  <div v-if="status === 'normal'" class="flex items-center w-full h-full gap-2">
    <div class="relative -mt-1.5 mr-1.5">
      <div
        class="relative aspect-square h-8 w-8 shrink-0 rounded-full border-[3px] border-accent-contrast"
      ></div>
      <div
        class="absolute left-1.5 top-1.5 flex aspect-square h-8 w-8 items-center justify-center rounded-full border-[3px] border-accent-contrast bg-accent-contrast"
      >
        <CheckIcon class="inline-block h-5 w-5 text-accent" />
      </div>
    </div>
    <div class="font-subheading leading-[1] text-center flex-1 text-balance">
      Check off answers you get correct to keep score.
    </div>
  </div>
  <div
    v-else-if="status === 'replayable'"
    class="h-full w-full flex justify-center items-center"
  >
    <button class="button button-accent-contrast text-lg" @click="show">
      Replay
    </button>

    <Transition
      enter-from-class="opacity-0"
      enter-active-class="transition-opacity duration-200 ease-in-out"
      enter-to-class=""
      leave-from-class=""
      leave-active-class="transition-opacity duration-200 ease-in-out"
      leave-to-class="opacity-0"
      @after-enter="show_content = true"
    >
      <div
        v-if="show_backdrop"
        class="fixed inset-0 z-50 h-full w-full overflow-hidden bg-background/90"
      >
        <div class="absolute inset-0 z-0" @click="hide"></div>
        <Transition
          enter-from-class="translate-y-full"
          enter-active-class="transition-transform duration-200 ease-in-out"
          enter-to-class=""
          leave-from-class=""
          leave-active-class="transition-transform duration-200 ease-in-out"
          leave-to-class="translate-y-full"
          @after-leave="show_backdrop = false"
        >
          <div
            v-if="show_content"
            class="absolute inset-0 top-auto z-20 w-full rounded-t-3xl bg-foreground text-background p-5 min-h-[300px] sm:max-w-md sm:mx-auto"
          >
            <button
              class="button button-primary-inverted button-icon p-1.5 absolute right-2 top-2"
              @click="hide"
            >
              <CloseIcon class="h-6 w-6" />
            </button>

            <div class="mt-8">
              <div class="text-center">
                <h2 class="font-heading text-3xl">Do you want to replay?</h2>
                <p class="mt-5">
                  You can replay this quiz now! Your original answers are saved
                  and count for leaderboards. When you replay, new answers are
                  only saved on your device. You can switch back to your saved
                  version anytime, which will erase the replay.
                </p>
                <div class="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2 text-lg">
                  <button
                    class="button button-primary-inverted"
                    @click="replay"
                  >
                    Replay
                  </button>
                  <button
                    class="button button-primary-outline-inverted"
                    @click="hide"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        </Transition>
      </div>
    </Transition>
  </div>
  <div
    v-else-if="status === 'back'"
    class="h-full w-full flex justify-center items-center"
  >
    <button
      class="button button-accent-contrast text-lg text-balance"
      @click="reset"
    >
      Switch back to saved version
    </button>
  </div>
</template>
