<script setup lang="ts">
import { ref } from "vue";
import type { AuthMode, SerializableCredsSchema } from "../schemas";
import CodeForm from "./code_form.vue";
import CredsForm, { type Props } from "./creds_form.vue";

defineProps<Props>();

type Status =
  | {
      step: "creds";
    }
  | {
      step: "code";
      mode: AuthMode;
      creds: SerializableCredsSchema;
    };

const status = ref<Status>({
  step: "creds",
});
</script>

<template>
  <Transition
    enter-from-class="opacity-0"
    enter-active-class="transition-opacity duration-150 ease"
    enter-to-class=""
    leave-from-class=""
    leave-active-class="transition-opacity duration-150 ease"
    leave-to-class="opacity-0"
    mode="out-in"
  >
    <CredsForm
      v-if="status.step === 'creds'"
      v-bind="$props"
      @success="
        (props) => {
          status = {
            step: 'code',
            ...props,
          };
        }
      "
    />
    <CodeForm
      v-else-if="status.step === 'code'"
      :mode
      :creds="status.creds"
      :internal_mode="status.mode"
      @reset="status = { step: 'creds' }"
    />
  </Transition>
</template>
