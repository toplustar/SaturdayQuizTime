<script setup lang="ts">
import { useMutation } from "@tanstack/vue-query";
import { toTypedSchema } from "@vee-validate/zod";
import { z } from "astro/zod";
import { actions } from "astro:actions";
import { useForm } from "vee-validate";
import { team_name_schema } from "~/lib/account/schemas";

const props = defineProps<{
  team_name?: string;
}>();

const { mutate, isPending, isError, error, isSuccess } = useMutation({
  mutationFn: (team_name: string) =>
    actions.account.update_team_name.orThrow({ team_name }),
  onSuccess: () => {
    window.location.reload();
  },
});

const { handleSubmit, defineField, meta, errors } = useForm({
  validationSchema: toTypedSchema(
    z.object({
      team_name: team_name_schema,
    })
  ),
  initialValues: {
    team_name: props.team_name,
  },
});

const [input, input_attrs] = defineField("team_name");

const on_submit = handleSubmit(({ team_name }) => {
  mutate(team_name);
});
</script>

<template>
  <form @submit.prevent="on_submit">
    <div class="mb-2">
      <label for="teamName" class="block mb-1">Team name</label>
      <input
        id="teamName"
        v-model="input"
        class="input disabled:opacity-50 w-full"
        v-bind="input_attrs"
        :disabled="isPending || !team_name"
      />
      <div v-if="errors.team_name && meta.touched" class="text-theme-red mt-1">
        {{ errors.team_name }}
      </div>
    </div>
    <button
      type="submit"
      :disabled="isPending || !meta.dirty || isSuccess"
      class="button button-primary w-full text-lg"
    >
      {{ isPending ? "Saving" : isSuccess ? "Saved!" : "Save" }}
    </button>
    <div
      v-if="isError"
      class="bg-theme-red text-utility-black p-2 mt-2 rounded"
    >
      {{ error?.message }}
    </div>
    <div
      v-if="isSuccess"
      class="bg-theme-green text-utility-black p-2 mt-2 rounded"
    >
      Success
    </div>
  </form>
</template>
