<script setup lang="ts">
import { useActor } from "@xstate/vue";
import { nextTick, ref } from "vue";
import { fromPromise } from "xstate";
import { Modal } from "~/lib/puzzles/components/modal";
import ArrowLeftIcon from "~icons/sqt/arrow_left";
import ValidIcon from "~icons/sqt/check";
import CloseIcon from "~icons/sqt/close";
import InvalidIcon from "~icons/sqt/miss";
import { guess_form_machine } from "../machines/guess_form";

const props = defineProps<{
  check_guess: (value: string) => boolean;
}>();

const emit = defineEmits<{
  "submit:guess": [guess: string];
}>();

const { snapshot, send } = useActor(
  guess_form_machine.provide({
    actors: {
      guessChecker: fromPromise(async ({ input: { guess } }) => {
        return props.check_guess(guess);
      }),
    },
  }),
  {
    input: {
      send_guess: (guess) => emit("submit:guess", guess),
    },
  }
);

const input_ref = ref<HTMLInputElement | null>(null);

const focus_input = async () => {
  await nextTick();
  setTimeout(() => input_ref.value?.focus(), 50);
};
</script>

<template>
  <Modal
    :open="snapshot.context.open"
    @update:open="
      (v) => {
        if (v && snapshot.can({ type: 'open' })) {
          send({ type: 'open' });
        } else if (!v && snapshot.can({ type: 'close' })) {
          send({ type: 'close' });
        }
      }
    "
  >
    <Modal.Trigger as-child>
      <slot />
    </Modal.Trigger>
    <Modal.Content
      class="!bg-foreground !text-background"
      @open-auto-focus="
        (e) => {
          e.preventDefault();
          focus_input();
        }
      "
    >
      <div class="flex justify-end mb-4">
        <Modal.Close
          class="button button-icon button-primary-inverted min-touch-target w-10 h-10"
        >
          <CloseIcon class="w-5 h-5" />
          <span class="sr-only">Close</span>
        </Modal.Close>
      </div>
      <Modal.Title class="font-heading text-center text-4xl font-medium mb-6">
        Take a guess
      </Modal.Title>
      <form @submit.prevent="send({ type: 'submit' })">
        <label>
          <span class="sr-only">Guess</span>
          <input
            ref="input_ref"
            type="text"
            placeholder="Enter guess"
            :value="snapshot.context.guess"
            class="uppercase placeholder:normal-case font-bold text-lg w-full py-2 px-4 rounded-full border-3 border-background bg-foreground text-background"
            @input="
              (event) =>
                send({
                  type: 'update',
                  value: (event.target as HTMLInputElement).value,
                })
            "
          />
        </label>
        <button
          type="submit"
          :disabled="!snapshot.can({ type: 'submit' })"
          :aria-disabled="!snapshot.can({ type: 'submit' })"
          :class="[
            'button button-primary-inverted w-full mt-2',
            snapshot.hasTag('submitting') && 'animate-pulse',
          ]"
        >
          {{ snapshot.hasTag("submitting") ? "Checking..." : "Submit guess" }}
        </button>
        <Modal.Close as-child>
          <button
            type="button"
            class="button button-link w-full mt-10 flex items-center justify-center gap-2"
          >
            <ArrowLeftIcon />
            <span>Back to clues</span>
          </button>
        </Modal.Close>
        <Transition
          enter-active-class="ease-out duration-300"
          enter-from-class="opacity-0"
          enter-to-class="opacity-100"
          leave-active-class="ease-in duration-200"
          leave-from-class="opacity-100"
          leave-to-class="opacity-0"
        >
          <div
            v-if="snapshot.matches({ opened: 'checked' })"
            class="fixed inset-0 z-50 bg-black/80 flex items-center justify-center"
          >
            <Transition
              enter-active-class="transition-transform ease-in-out duration-1000"
              enter-from-class="scale-90 rotate-[-360deg]"
              enter-to-class="opacity-100"
              appear
            >
              <div class="bg-white text-black rounded-full p-6">
                <ValidIcon v-if="snapshot.context.valid" class="h-20 w-20" />
                <InvalidIcon v-else class="h-20 w-20" />
              </div>
            </Transition>
          </div>
        </Transition>
      </form>
    </Modal.Content>
  </Modal>
</template>
