<script setup lang="ts">
import { useMutation } from "@tanstack/vue-query";
import { actions } from "astro:actions";
import {
  SelectContent,
  SelectItem,
  SelectItemText,
  SelectPortal,
  SelectRoot,
  SelectTrigger,
  SelectValue,
  SelectViewport,
} from "radix-vue";
import type { Tables } from "supabase/database.types";
import { ref, watch } from "vue";
import ArrowLeftIcon from "~icons/sqt/arrow_left";

type Notify = Tables<"users">["notify"];
type SerializableNotify = Exclude<Notify, null> | "null";

const serialize = (input: Notify): SerializableNotify => input ?? "null";
const parse = (input: SerializableNotify): Notify =>
  input === "null" ? null : input;

const props = defineProps<{
  notify: Notify;
  available_methods: {
    phone: boolean;
    email: boolean;
  };
}>();

const { mutate, isPending, isError, error } = useMutation({
  mutationFn: (notify: Notify) =>
    actions.account.update_notify.orThrow({ notify }),
});

interface Option {
  value: SerializableNotify;
  label: string;
}

const options: Array<Option> = [
  {
    value: "null",
    label: "Do not notify me",
  },
  ...(props.available_methods.phone
    ? [
        {
          value: "phone",
          label: "By phone",
        } satisfies Option,
      ]
    : []),
  ...(props.available_methods.email
    ? [
        {
          value: "email",
          label: "By email",
        } satisfies Option,
      ]
    : []),
];

const selected_option = ref<SerializableNotify>(serialize(props.notify));

watch(selected_option, (value) => {
  mutate(parse(value));
});
</script>

<template>
  <p class="mb-1">Notify settings</p>
  <SelectRoot v-model="selected_option" :disabled="isPending">
    <SelectTrigger
      aria-label="Notify settings"
      class="button button-primary w-full text-lg justify-between"
    >
      <SelectValue class="pl-1" />
      <ArrowLeftIcon class="-rotate-90 size-4" />
    </SelectTrigger>
    <SelectPortal>
      <SelectContent
        position="popper"
        class="bg-background p-2 rounded-lg border-2 border-foreground/25 w-[--radix-select-trigger-width] z-50"
        :side-offset="5"
      >
        <SelectViewport>
          <SelectItem
            v-for="option in options"
            :key="option.value"
            :value="option.value"
            :disabled="option.value === selected_option"
            class="data-[state=checked]:bg-theme-yellow data-[state=checked]:text-accent-contrast data-[state=unchecked]:data-[highlighted]:bg-background-alt/75 p-1 rounded-md data-[state=unchecked]:cursor-pointer focus:outline-none focus:bg-background-alt/75"
          >
            <SelectItemText>
              {{ option.label }}
            </SelectItemText>
          </SelectItem>
        </SelectViewport>
      </SelectContent>
    </SelectPortal>
  </SelectRoot>
  <div v-if="isError" class="bg-theme-red text-utility-black p-2 mt-2 rounded">
    {{ error?.message }}
  </div>
</template>
