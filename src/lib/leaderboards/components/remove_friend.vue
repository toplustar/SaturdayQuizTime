<script setup lang="ts">
import { useMutation } from "@tanstack/vue-query";
import { useScrollLock } from "@vueuse/core";
import { actions } from "astro:actions";
import { computed, onMounted, ref, watch } from "vue";
import type { LeaderboardFriend } from "~/lib/leaderboards/usecases/get_user_leaderboard";
import CloseIcon from "~icons/sqt/close";

const props = defineProps<{
  user: LeaderboardFriend;
}>();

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

const { mutate, isPending, isSuccess, isError, error } = useMutation({
  mutationFn: () =>
    actions.leaderboards.delete_user_relationship.orThrow({
      user_id: props.user.id,
    }),
  onSuccess: () => {
    window.location.reload();
  },
});

const disabled = computed(() => isPending.value || isSuccess.value);
</script>

<template>
  <li
    class="flex w-full items-center justify-between rounded-full bg-foreground p-1 text-background"
  >
    <div
      class="flex-1 px-2 font-subheading uppercase overflow-hidden text-ellipsis whitespace-nowrap"
    >
      <span>{{ user.team_name }}</span>
    </div>

    <button
      class="button button-accent [--accent-color:--color-theme-red] py-0.5 px-2.5"
      @click="show"
    >
      Remove
    </button>
  </li>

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
            :disabled
            @click="hide"
          >
            <CloseIcon class="h-6 w-6" />
          </button>

          <div class="mt-8">
            <div class="text-center">
              <h2 class="font-heading text-3xl">
                Remove {{ user.team_name }} from your leaderboards?
              </h2>
              <div class="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2 text-lg">
                <button
                  :disabled
                  class="button button-primary-inverted"
                  @click="() => mutate()"
                >
                  {{
                    isPending ? "Removing..." : isSuccess ? "Done!" : "Remove"
                  }}
                </button>
                <button
                  :disabled
                  class="button button-primary-outline-inverted"
                  @click="hide"
                >
                  Cancel
                </button>
              </div>
              <div
                v-if="isError"
                class="bg-theme-red text-left text-utility-black p-2 mt-2 rounded"
              >
                {{ error?.message }}
              </div>
            </div>
          </div>
        </div>
      </Transition>
    </div>
  </Transition>
</template>
