<script setup lang="ts">
import { useMutation } from "@tanstack/vue-query";
import { toTypedSchema } from "@vee-validate/zod";
import { link } from "astro-typed-links/link";
import { z } from "astro/zod";
import { actions } from "astro:actions";
import { useForm } from "vee-validate";
import { team_name_schema } from "~/lib/account/schemas";
import { Form } from "~/lib/core/components/ui/form";
import { use_mask_value, vMask } from "~/lib/core/mask";
import { email_schema, promotion_code_schema } from "~/lib/gift/schemas";

const props = defineProps<{
  default_code?: string;
}>();

const CODE_MASK = "********";

const code_mask = use_mask_value();

const schema = z.object({
  code: promotion_code_schema
    .refine(() => code_mask.value.completed, {
      message: "Invalid",
    })
    .transform((val) => val.toUpperCase()),
  email: email_schema,
  team_name: team_name_schema,
});

const { mutate, isPending, isSuccess, isError, error } = useMutation({
  mutationFn: (input: z.infer<typeof schema>) =>
    actions.gift.redeem_subscription.orThrow({
      promotion_code: input.code,
      email: input.email,
      team_name: input.team_name,
    }),
  onSuccess: () => {
    window.location.assign(link("/premium-complete/"));
  },
});

const { handleSubmit, defineField, meta, errors, isFieldTouched } = useForm({
  validationSchema: toTypedSchema(schema),
  initialValues: {
    code: props.default_code,
  },
});

const [code, code_attrs] = defineField("code");
const [email, email_attrs] = defineField("email");
const [team_name, team_name_attrs] = defineField("team_name");

const on_submit = handleSubmit((values) => {
  mutate({
    ...values,
    code: code_mask.value.unmasked,
  });
});
</script>

<template>
  <div class="mt-8">
    <form
      class="bg-background-alt mt-8 rounded-2xl p-6 grid grid-cols-1 md:grid-cols-2 gap-4"
      @submit.prevent="on_submit"
    >
      <Form.Field
        id="code"
        :touched="isFieldTouched('code')"
        :error="errors.code"
      >
        <Form.Label>Gift code</Form.Label>
        <Form.Input>
          <input
            v-model="code"
            v-mask="{
              mask: CODE_MASK,
              value: code_mask,
              eager: true,
            }"
            type="text"
            name="code"
            v-bind="code_attrs"
            :placeholder="CODE_MASK.replaceAll('*', '#')"
            :disabled="isPending"
          />
        </Form.Input>
      </Form.Field>
      <Form.Field
        id="email"
        :touched="isFieldTouched('email')"
        :error="errors.email"
      >
        <Form.Label>Email</Form.Label>
        <Form.Input>
          <input
            v-model="email"
            type="email"
            name="email"
            v-bind="email_attrs"
            placeholder="Eg. jeff@sean.com.au"
            :disabled="isPending"
          />
        </Form.Input>
      </Form.Field>
      <Form.Field
        id="team_name"
        :touched="isFieldTouched('team_name')"
        :error="errors.team_name"
      >
        <Form.Label>Team Name</Form.Label>
        <Form.Input>
          <input
            v-model="team_name"
            type="text"
            name="team_name"
            v-bind="team_name_attrs"
            placeholder="Eg. Jeff and Sean"
            :disabled="isPending"
          />
        </Form.Input>
      </Form.Field>
      <button
        type="submit"
        :disabled="isPending || isSuccess || !meta.dirty || !meta.valid"
        class="button button-primary text-lg md:col-span-2"
      >
        {{
          isSuccess ? "Redirecting..." : isPending ? "Redeeming..." : `Redeem`
        }}
      </button>
    </form>
    <div
      v-if="isError"
      class="bg-theme-red p-2 rounded-xl mt-2 font-subheading text-sm text-center text-utility-black"
    >
      {{ error?.message ?? "An unknown error occured" }}
    </div>
  </div>
</template>
