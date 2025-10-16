<script setup lang="ts">
import { useMutation } from "@tanstack/vue-query";
import { useCounter, useIntervalFn } from "@vueuse/core";
import { link } from "astro-typed-links/link";
import { actions } from "astro:actions";
import { Label, PinInputInput, PinInputRoot } from "radix-vue";
import { computed, onMounted, ref } from "vue";
import { format_time } from "~/lib/core/format";
import { Phone } from "~/lib/core/phone";
import ArrowLeftIcon from "~icons/sqt/arrow_left";
import type { AuthMode, SerializableCredsSchema } from "../schemas";

const props = defineProps<{
  mode: AuthMode;
  internal_mode: AuthMode;
  creds: SerializableCredsSchema;
}>();

defineEmits<{
  reset: [];
}>();

const THIRTY_SECONDS = 30;

const { mutate, isPending, isError, isSuccess, error } = useMutation({
  mutationFn: async (code: string): Promise<string> => {
    await actions.auth.verify_otp.orThrow({
      mode: props.internal_mode,
      token: code,
      ...props.creds,
    });

    if (props.internal_mode === "update_creds") {
      return link("/account/");
    }

    const redirect_url = new URLSearchParams(window.location.search).get(
      "redirect_url"
    );

    if (props.internal_mode === "register") {
      return redirect_url ?? link("/subscribe-complete/");
    }

    // login
    return redirect_url ?? link("/quizzes/");
  },
  onSuccess: (location) => {
    window.location.assign(location);
  },
});

const { seconds, reset } = use_timer();

function use_timer() {
  const { count, dec, reset } = useCounter(THIRTY_SECONDS, {
    min: 0,
    max: THIRTY_SECONDS,
  });
  const { pause, resume } = useIntervalFn(() => {
    dec(1);
    if (count.value === 0) {
      pause();
    }
  }, 1000);

  return {
    seconds: computed(() => count.value),
    reset: () => {
      reset();
      resume();
    },
  };
}

const code = ref<Array<string>>([]);
const can_submit = computed(() => code.value.length === 6);

const on_submit = () => {
  mutate(code.value.join(""));
};

const input_refs = ref<Array<InstanceType<typeof PinInputInput>>>([]);
onMounted(() => {
  (
    input_refs.value[0]?.$refs.inputRef as HTMLInputElement | undefined
  )?.focus();
});
</script>

<template>
  <div>
    <h1 class="text-balance text-center font-heading text-4xl">
      {{
        {
          login: "Verify account",
          register: "Verify account",
          update_creds: `Verify ${creds.type}`,
        }[mode]
      }}
    </h1>
    <p class="mt-4 text-center text-lg">
      Enter the 6-digit code we have sent to
      <span class="font-bold block">
        {{
          creds.type === "phone"
            ? Phone.from_local(creds.phone)!.formatted
            : creds.email
        }}
      </span>
    </p>
    <form
      class="bg-background-alt mt-8 rounded-2xl p-6 grid grid-cols-1 gap-6"
      @submit.prevent="on_submit"
    >
      <div>
        <Label for="pin-input" class="sr-only">Code</Label>
        <PinInputRoot
          id="pin-input"
          v-model="code"
          class="grid grid-cols-6 gap-1 sm:gap-2 max-w-xs mx-auto"
          otp
          required
          type="number"
        >
          <PinInputInput
            v-for="(id, index) in 6"
            :key="id"
            ref="input_refs"
            :index
            class="aspect-square bg-background rounded-xl text-xl text-center font-heading border-0 text-foreground ring-foreground ring-2 ring-inset placeholder:text-foreground/60 focus:ring-[3px] focus:outline-none disabled:opacity-50"
            :disabled="isPending || isSuccess"
          />
        </PinInputRoot>
      </div>
      <button
        type="submit"
        :disabled="isPending || isSuccess || !can_submit"
        class="button button-primary text-lg"
      >
        {{
          isPending
            ? "Verifying..."
            : isSuccess
              ? "Redirecting..."
              : "Verify code"
        }}
      </button>
    </form>
    <div class="flex justify-between gap-2 mt-2">
      <button
        type="button"
        class="p-2 font-bold font-subheading text-sm flex items-center gap-1"
        @click="$emit('reset')"
      >
        <ArrowLeftIcon class="w-3 h-3" aria-hidden="true" />
        <span
          >Back to
          {{
            {
              login: "sign-in",
              register: "subscription",
              update_creds: "credentials update",
            }[mode]
          }}</span
        >
      </button>
      <button
        type="button"
        class="p-2 font-bold font-subheading text-sm disabled:opacity-50"
        :disabled="seconds > 0"
        @click="
          async () => {
            reset();
            await actions.auth.send_otp({ mode: internal_mode, ...creds });
          }
        "
      >
        <span v-if="seconds > 0">
          Resend in
          <span class="tabular-nums">{{ format_time(seconds) }}</span>
        </span>
        <span v-else>Resend code</span>
      </button>
    </div>

    <div
      class="bg-theme-yellow p-2 rounded-xl mt-8 font-subheading text-sm text-center text-utility-black"
    >
      Didn't receive a code? Check your {{ creds.type }}'s spam or junk folder.
    </div>
    <div
      v-if="isError"
      class="bg-theme-red p-2 rounded-xl mt-2 font-subheading text-sm text-center text-utility-black"
    >
      {{ error?.message ?? "An unknown error occured" }}
    </div>
  </div>
</template>
